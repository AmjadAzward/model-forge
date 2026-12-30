from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from .algorithms import Config
from .store import create, get, remove, update
from .worker import submit

router = APIRouter()


class Graph(BaseModel):
    name: str
    config: Config
    positions: dict[str, tuple[float, float]]
    edges: list[tuple[str, str]]

    def check(self):
        stages = ["Dataset", "Preprocess", "AutoML", "Evaluate"]
        if set(self.positions) != set(stages) or sorted(self.edges) != sorted(
            zip(stages, stages[1:])
        ):
            raise HTTPException(
                422, "Connect Dataset → Preprocess → AutoML → Evaluate in order"
            )
        return get("datasets", self.config.dataset)["project"]


@router.post("/pipelines")
def save(g: Graph):
    return create("pipelines", g.check(), **g.model_dump())


@router.patch("/pipelines/{id}")
def edit(id: str, g: Graph):
    if g.check() != get("pipelines", id)["project"]:
        raise HTTPException(409, "Project mismatch")
    return update("pipelines", id, **g.model_dump())


@router.delete("/pipelines/{id}")
def delete(id: str):
    return remove("pipelines", id)


@router.post("/pipelines/{id}/validate")
def validate(id: str):
    Graph(**get("pipelines", id)).check()
    return {"valid": True}


@router.post("/pipelines/{id}/execute")
def execute(id: str):
    g = Graph(**get("pipelines", id))
    g.check()
    return submit(g.config)
