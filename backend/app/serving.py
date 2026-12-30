import time

import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException, Response, UploadFile
from pydantic import BaseModel, Field
from skops.io import loads

from .algorithms import Config, inputs
from .data import frame, rows
from .store import checked, create, get, listing, remove, update

router = APIRouter()


class Register(BaseModel):
    experiment: str
    name: str = Field(min_length=1, max_length=80)


@router.post("/models/register")
def register(r: Register):
    exp = get("experiments", r.experiment)
    versions = [m for m in listing("models", exp["project"]) if m["name"] == r.name]
    return create(
        "models",
        exp["project"],
        version=len(versions) + 1,
        stage="draft",
        **r.model_dump(),
    )


@router.post("/models/{id}/promote")
def promote(id: str):
    get("models", id)
    return update("models", id, stage="approved")


def experiment(model):
    return get("experiments", get("models", model)["experiment"])


def load(exp):
    if exp["file"].endswith(".zip"):
        from .deep import Predictor

        return Predictor(Config(**exp["config"]), exp, checked(exp))
    # Only locally trained artifacts may enter this path. Never infer trust from the archive.
    trusted = ["numpy.dtype", "sklearn.tree._tree.Tree"]
    if exp["name"].startswith("HistGradientBoosting"):
        trusted.append(
            "sklearn.ensemble._hist_gradient_boosting.predictor.TreePredictor"
        )
    if exp["name"] in {
        "KNeighborsClassifier",
        "KNeighborsRegressor",
        "LocalOutlierFactor",
    }:
        trusted.extend(
            [
                "sklearn.metrics._dist_metrics.EuclideanDistance64",
                "sklearn.neighbors._kd_tree.KDTree",
            ]
        )
    if exp["name"] in {"MLPClassifier", "MLPRegressor"}:
        trusted.append("sklearn.neural_network._stochastic_optimizers.AdamOptimizer")
    return loads(checked(exp), trusted=trusted)


@router.post("/models/{id}/export")
def export(id: str):
    exp = experiment(id)
    load(exp)
    return Response(
        checked(exp),
        media_type="application/octet-stream",
        headers={
            "Content-Disposition": "attachment; filename=model.zip"
            if exp["file"].endswith(".zip")
            else "attachment; filename=model.skops"
        },
    )


class Deploy(BaseModel):
    model: str
    replace: str = ""


@router.post("/deployments")
def deploy(d: Deploy):
    m = get("models", d.model)
    exp = experiment(d.model)
    if not exp["predictable"]:
        raise HTTPException(422, "Estimator has no predict method")
    load(exp)
    if d.replace:
        old = get("deployments", d.replace)
        if old["project"] != m["project"] or old["name"] != m["name"]:
            raise HTTPException(409, "Select another version of this model")
        return update("deployments", d.replace, model=d.model, previous=old["model"])
    return create(
        "deployments", m["project"], name=m["name"], model=d.model, previous=None
    )


@router.post("/deployments/{id}/rollback")
def rollback(id: str):
    d = get("deployments", id)
    if not d["previous"]:
        raise HTTPException(409, "No previous version")
    return deploy(Deploy(model=d["previous"], replace=id))


@router.delete("/deployments/{id}")
def disable(id: str):
    return remove("deployments", id)


def reference(exp):
    c = Config(**exp["config"])
    return inputs(frame(get("datasets", c.dataset)), c)


@router.get("/deployments/{id}/schema")
def schema(id: str):
    exp = experiment(get("deployments", id)["model"])
    x, _ = reference(exp)
    return dict(features=x.dtypes.astype(str).to_dict(), example=rows(x.head(1)))


@router.get("/deployments/{id}/health")
def health(id: str):
    load(experiment(get("deployments", id)["model"]))
    return {"status": "ok"}


class Batch(BaseModel):
    rows: list[dict[str, str | int | float | None]] = Field(
        min_length=1, max_length=1000
    )


def validate(batch, exp):
    cols = exp["features"]
    if any(set(r) != set(cols) for r in batch.rows):
        raise HTTPException(422, "Supply exactly the expected features")
    x = pd.DataFrame(batch.rows, columns=cols)
    original, _ = reference(exp)
    for col in cols:
        if pd.api.types.is_numeric_dtype(original[col]):
            x[col] = pd.to_numeric(x[col], errors="raise").astype(float)
            if np.isinf(x[col]).any():
                raise ValueError("Nonfinite input")
        else:
            x[col] = x[col].astype("string").astype(object)
            x[col] = x[col].where(
                x[col].notna(), "" if col == exp["config"]["text"] else np.nan
            )
    return x


@router.post("/deployments/{id}/predict")
@router.post("/deployments/{id}/predict/batch")
def predict(id: str, batch: Batch):
    d = get("deployments", id)
    start = time.perf_counter()
    result = {}
    ok = False
    try:
        exp = experiment(d["model"])
        x = validate(batch, exp)
        model = load(exp)
        result["predictions"] = model.predict(x).tolist()
        if hasattr(model, "predict_proba"):
            result.update(
                probabilities=model.predict_proba(x).tolist(),
                classes=model.classes_.tolist(),
            )
        ok = True
    finally:
        ms = (time.perf_counter() - start) * 1000
        event = create(
            "monitoring",
            d["project"],
            deployment=id,
            model=d["model"],
            success=ok,
            latency_ms=ms,
            count=len(batch.rows),
        )
    return dict(**result, latency_ms=ms, request=event["id"], model=d["model"])


@router.post("/deployments/{id}/predict/image")
def predict_image(id: str, file: UploadFile):
    from .data import LIMIT
    from .vision import image, pixels

    raw = file.file.read(LIMIT + 1)
    if len(raw) > LIMIT:
        raise HTTPException(413, "Image too large")
    try:
        row = dict(zip(pixels, image(raw).tolist()))
    except Exception as exc:
        raise HTTPException(422, "Invalid image or missing imaging extra") from exc
    return predict(id, Batch(rows=[row]))
