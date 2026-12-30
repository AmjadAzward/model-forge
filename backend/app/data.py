import json
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

import numpy as np
import pandas as pd
import pyarrow.parquet as pq
from fastapi import HTTPException

from .store import artifact, checked, create, get, listing

LIMIT = 8 * 1024**2


def parse(raw: bytes, name: str):
    if not raw or len(raw) > LIMIT:
        raise ValueError("Supply a nonempty file up to 8 MiB")
    stream = BytesIO(raw)
    ext = Path(name).suffix.lower()
    if ext in (".csv", ".tsv"):
        df = pd.read_csv(
            stream, sep="," if ext == ".csv" else "\t", compression=None, nrows=50001
        )
    elif ext in (".json", ".jsonl"):
        df = pd.read_json(stream, lines=ext == ".jsonl", convert_dates=False)
    elif ext == ".xlsx":
        with ZipFile(stream) as z:
            if sum(i.file_size for i in z.infolist()) > 4 * LIMIT:
                raise ValueError("Workbook too large")
        df = pd.read_excel(stream, engine="openpyxl", nrows=50001)
    elif ext == ".parquet":
        m = pq.ParquetFile(stream).metadata
        if (
            m.num_rows > 50000
            or sum(m.row_group(i).total_byte_size for i in range(m.num_row_groups))
            > 4 * LIMIT
        ):
            raise ValueError("Parquet too large")
        stream.seek(0)
        df = pd.read_parquet(stream, engine="pyarrow")
    else:
        raise ValueError("Unsupported file extension")
    if df.empty or len(df) > 50000 or df.shape[1] > 100 or df.size > 1000000:
        raise ValueError(
            "Expected 1–50,000 rows, up to 100 columns and one million cells"
        )
    df.columns = df.columns.map(str)
    if not df.columns.is_unique or any(not c.strip() or len(c) > 128 for c in df):
        raise ValueError("Use unique, short column names")
    for c in df:
        if not pd.api.types.is_numeric_dtype(df[c]):
            df[c] = df[c].astype("string")
    return df.replace([np.inf, -np.inf], np.nan)


def rows(df):
    return json.loads(df.to_json(orient="records", date_format="iso"))


def frame(row):
    return pd.read_parquet(BytesIO(checked(row)))


def ingest(project, name, raw, description=""):
    get("projects", project)
    try:
        df = parse(raw, name)
        buf = BytesIO()
        df.to_parquet(buf, index=False)
    except Exception as e:
        raise HTTPException(422, str(e)[:200]) from e
    previous = listing("datasets", project)
    blob = artifact(buf.getvalue(), ".parquet")
    return create(
        "datasets",
        project,
        name=name,
        description=description,
        version=1 + sum(d["name"] == name for d in previous),
        duplicate_of=next(
            (d["id"] for d in previous if d["sha256"] == blob["sha256"]), None
        ),
        rows=len(df),
        columns=list(df),
        size=len(raw),
        **blob,
    )


def profile(df):
    numeric = df.select_dtypes("number")
    warnings = []
    stats = []
    for c, s in df.items():
        unique = s.nunique()
        if unique <= 1:
            warnings.append(f"{c} is constant or empty")
        if unique == len(s):
            warnings.append(f"{c} may identify rows")
        if s.isna().mean() > 0.2:
            warnings.append(f"{c} has over 20% missing")
        info = dict(
            column=c,
            dtype=str(s.dtype),
            unique=unique,
            missing=int(s.isna().sum()),
            missing_pct=s.isna().mean() * 100,
            top={str(k): int(v) for k, v in s.value_counts().head(10).items()},
        )
        if c in numeric and unique:
            a, b = s.quantile([0.25, 0.75])
            gap = b - a
            counts, edges = np.histogram(s.dropna(), bins=12)
            info.update(
                s.describe().to_dict(),
                variance=s.var(),
                skew=s.skew(),
                kurtosis=s.kurt(),
                iqr=gap,
                outliers=int(((s < a - 1.5 * gap) | (s > b + 1.5 * gap)).sum()),
                histogram=[
                    dict(x=float(x), count=int(n)) for x, n in zip(edges, counts)
                ],
            )
        stats.append(info)
    corr = numeric.corr()
    for i, c in enumerate(corr):
        for k in corr.columns[:i]:
            if abs(corr.loc[c, k]) > 0.95:
                warnings.append(f"{c} and {k} highly correlated · check for leakage")
    return dict(
        columns=json.loads(pd.DataFrame(stats).to_json(orient="records")),
        duplicates=int(df.duplicated().sum()),
        memory=int(df.memory_usage(deep=True).sum()),
        warnings=warnings,
        correlations=json.loads(corr.to_json()),
    )
