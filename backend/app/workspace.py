import asyncio
import json
import os
import platform

import psutil
from fastapi import APIRouter, Form, HTTPException, Query, UploadFile
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel, Field

from .algorithms import Config, features, inputs, library
from .data import LIMIT, frame, ingest, profile, rows
from .store import checked, create, get, listing, remove, update
from .worker import lock, submit

router = APIRouter()


@router.get("/system")
def system():
    deep = cuda = mps = False
    try:
        import torch

        deep = True
        cuda = torch.cuda.is_available()
        mps = torch.backends.mps.is_available()
    except (ImportError, OSError):
        pass
    return dict(
        platform=platform.platform(),
        cpu=platform.machine(),
        cores=psutil.cpu_count(),
        available_mb=psutil.virtual_memory().available // 2**20,
        device="cpu",
        deep=deep,
        gpu=cuda or mps,
        cuda=cuda,
        mps=mps,
        workers=int(os.getenv("FORGE_WORKERS", "1")),
        memory_limit_mb=int(os.getenv("FORGE_MEMORY_MB", "1500")),
    )


@router.get("/algorithms")
def algorithms():
    return {k: list(v) for k, v in library.items()}


class Project(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str = Field("", max_length=500)
    task: str = "classification"
    archived: bool = False


@router.post("/projects")
def new(p: Project):
    return create("projects", **p.model_dump())


@router.patch("/projects/{id}")
def edit(id: str, p: Project):
    get("projects", id)
    return update("projects", id, **p.model_dump(exclude_unset=True))


def busy(project):
    if any(j["status"] in ("queued", "running") for j in listing("jobs", project)):
        raise HTTPException(409, "Wait for training or cancel it")


@router.delete("/projects/{id}")
def delete(id: str):
    busy(id)
    for kind in (
        "deployments",
        "monitoring",
        "models",
        "experiments",
        "jobs",
        "pipelines",
        "datasets",
    ):
        for row in listing(kind, id):
            remove(kind, row["id"])
    return remove("projects", id)


@router.post("/datasets/upload")
def upload(file: UploadFile, project: str = Form(...), description: str = Form("")):
    return ingest(project, file.filename or "", file.file.read(LIMIT + 1), description)


@router.post("/projects/{id}/sample")
def sample(id: str):
    import pandas as pd
    from sklearn.datasets import make_classification

    x, y = make_classification(n_samples=300, n_features=5, random_state=42)
    df = pd.DataFrame(x, columns=list("abcde"))
    df["label"] = y
    return ingest(
        id,
        "synthetic.csv",
        df.to_csv(index=False).encode(),
        "Synthetic binary classification · seed 42",
    )


@router.delete("/datasets/{id}")
def delete_data(id: str):
    project = get("datasets", id)["project"]
    busy(project)
    if any(
        r["config"]["dataset"] == id
        for k in ("experiments", "pipelines")
        for r in listing(k, project)
    ):
        raise HTTPException(
            409, "Dataset in use. Delete project to clear associated artifacts."
        )
    return remove("datasets", id)


@router.get("/datasets/{id}/preview")
def preview(
    id: str, offset: int = Query(0, ge=0), limit: int = Query(20, ge=1, le=200)
):
    return rows(frame(get("datasets", id)).iloc[offset : offset + limit])


@router.get("/datasets/{id}/profile")
def stats(id: str):
    return profile(frame(get("datasets", id)))


@router.get("/datasets/{id}/export")
def export(id: str):
    return Response(
        checked(get("datasets", id)),
        media_type="application/octet-stream",
        headers={"Content-Disposition": "attachment; filename=dataset.parquet"},
    )


@router.post("/features/preview")
@router.post("/preprocessing/preview")
def transform(c: Config):
    import pandas as pd

    x, _ = inputs(frame(get("datasets", c.dataset)).head(200), c)
    pipe = features(x, c)
    z = pipe.fit_transform(x)
    return rows(pd.DataFrame(z[:10], columns=pipe.get_feature_names_out()))


@router.post("/training")
@router.post("/automl")
def start(c: Config):
    return submit(c)


@router.post("/jobs/{id}/cancel")
def cancel(id: str):
    with lock:
        if get("jobs", id)["status"] not in ("queued", "running"):
            raise HTTPException(409, "Job already ended")
        return update("jobs", id, status="cancelled")


@router.post("/jobs/{id}/retry")
def retry(id: str):
    return submit(Config(**get("jobs", id)["config"]))


@router.get("/jobs/{id}/events")
def events(id: str):
    get("jobs", id)

    async def stream():
        while True:
            job = get("jobs", id)
            yield "data: " + json.dumps(job) + "\n\n"
            if job["status"] not in ("queued", "running"):
                break
            await asyncio.sleep(1)

    return StreamingResponse(stream(), media_type="text/event-stream")


@router.get("/experiments/{id}/metrics")
def metrics(id: str):
    return get("experiments", id)["metrics"]


@router.get("/experiments/{id}/artifacts")
def artifacts(id: str):
    row = get("experiments", id)
    return {k: row[k] for k in ("file", "sha256", "features", "config")}
