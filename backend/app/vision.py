from io import BytesIO
from pathlib import PurePosixPath
from zipfile import ZipFile

import numpy as np
import pandas as pd
from fastapi import APIRouter, Form, HTTPException, UploadFile

from .data import LIMIT
from .store import artifact, create, get, listing

router = APIRouter()
pixels = [f"pixel_{i}" for i in range(256)]


def image(raw: bytes):
    from PIL import Image

    with Image.open(BytesIO(raw), formats=["JPEG", "PNG"]) as img:
        if img.width > 2048 or img.height > 2048:
            raise ValueError("Image exceeds 2048 pixels per side")
        return (
            np.asarray(img.convert("L").resize((16, 16)), dtype=np.float32) / 255
        ).ravel()


def images(raw: bytes):
    if len(raw) > LIMIT:
        raise ValueError("ZIP exceeds 8 MiB")
    values = []
    labels = []
    with ZipFile(BytesIO(raw)) as z:
        infos = z.infolist()
        if len(infos) > 1100 or sum(i.file_size for i in infos) > 32 * 1024**2:
            raise ValueError("Archive too large")
        for i in infos:
            path = PurePosixPath(i.filename)
            if (
                path.is_absolute()
                or ".." in path.parts
                or "\\" in i.filename
                or i.flag_bits & 1
                or (i.external_attr >> 16) & 0o170000 == 0o120000
            ):
                raise ValueError("Invalid archive entry")
            if i.is_dir():
                continue
            if (
                len(path.parts) != 2
                or path.suffix.lower() not in {".jpg", ".jpeg", ".png"}
                or len(values) >= 1000
            ):
                raise ValueError(
                    "Expected up to 1000 class/image.png or class/image.jpg files"
                )
            values.append(image(z.read(i)))
            labels.append(path.parts[0])
    if not 2 <= len(set(labels)) <= 50:
        raise ValueError("Expected 2 to 50 classes")
    return pd.DataFrame(values, columns=pixels).assign(label=labels)


@router.post("/datasets/images")
def upload(file: UploadFile, project: str = Form(...)):
    get("projects", project)
    raw = file.file.read(LIMIT + 1)
    try:
        df = images(raw)
    except ImportError as e:
        raise HTTPException(422, "Install the deep extra") from e
    except Exception as e:
        raise HTTPException(422, "Invalid image archive") from e
    blob = artifact(df.to_parquet(index=False), ".parquet")
    name = file.filename
    return create(
        "datasets",
        project,
        name=name,
        version=1 + sum(r["name"] == name for r in listing("datasets", project)),
        rows=len(df),
        columns=list(df),
        size=len(raw),
        classes=df.label.value_counts().to_dict(),
        **blob,
    )
