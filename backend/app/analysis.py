import pandas as pd
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from scipy.spatial.distance import jensenshannon
from scipy.stats import ks_2samp, wasserstein_distance
from sklearn.metrics import accuracy_score, mean_absolute_error

from .data import frame
from .serving import load, reference
from .store import create, get

router = APIRouter()


class Compare(BaseModel):
    reference: str
    current: str


@router.post("/monitoring/drift")
def drift(d: Compare):
    ref = get("datasets", d.reference)
    cur = get("datasets", d.current)
    if ref["project"] != cur["project"]:
        raise HTTPException(409, "Select datasets in one project")
    a, b = frame(ref), frame(cur)
    report = []
    for col in a.columns.intersection(b.columns):
        x, y = a[col].dropna(), b[col].dropna()
        if x.empty or y.empty:
            continue
        if all(pd.api.types.is_numeric_dtype(v) for v in [x, y]):
            stat, p = ks_2samp(x, y)
            report.append(
                dict(
                    column=col,
                    ks=float(stat),
                    p=float(p),
                    wasserstein=float(wasserstein_distance(x, y)),
                )
            )
        else:
            u, v = (
                x.astype(str)
                .value_counts()
                .align(y.astype(str).value_counts(), fill_value=0)
            )
            report.append(dict(column=col, js_distance=float(jensenshannon(u, v))))
    return create("monitoring", ref["project"], report=report, **d.model_dump())


class Audit(BaseModel):
    experiment: str
    column: str = ""


@router.post("/explainability")
def explain(a: Audit):
    return get("experiments", a.experiment)["metrics"].get("importance", {})


@router.post("/fairness")
def audit(a: Audit):
    exp = get("experiments", a.experiment)
    x, y = reference(exp)
    df = frame(get("datasets", exp["config"]["dataset"]))
    if y is None or a.column not in df or a.column == exp["config"]["target"]:
        raise HTTPException(422, "Select a sensitive attribute for a supervised model")
    idx = exp["test"]
    groups = df.loc[idx, a.column].astype(str)
    if groups.nunique() > 30:
        raise ValueError("Choose a column with at most 30 groups")
    pred = pd.Series(load(exp).predict(x.loc[idx]), index=idx)
    score = (
        accuracy_score
        if exp["config"]["task"] == "classification"
        else mean_absolute_error
    )
    return [
        dict(
            group=g,
            n=len(i),
            metric=score.__name__,
            value=float(score(y.loc[i], pred.loc[i])),
        )
        for g, i in groups.groupby(groups).groups.items()
    ]
