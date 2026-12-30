import os
import secrets
import time
import uuid
from collections import deque
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .analysis import router as analysis
from .forecast import router as forecast
from .graphs import router as graphs
from .serving import router as serving
from .store import db, get, listing, meta
from .vision import router as vision
from .worker import recover
from .workspace import router


@asynccontextmanager
async def lifespan(app):
    meta.create_all(db)
    recover()
    yield


app = FastAPI(title="ModelForge", lifespan=lifespan)
origins = os.getenv(
    "FORGE_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
).split(",")
requests = deque()


@app.middleware("http")
async def protect(request: Request, call_next):
    key = os.getenv("FORGE_KEY")
    if request.method != "OPTIONS":
        if request.headers.get("origin") and request.headers["origin"] not in origins:
            return JSONResponse({"detail": "Origin denied"}, 403)
        if key and not secrets.compare_digest(
            request.headers.get("x-api-key", ""), key
        ):
            return JSONResponse({"detail": "API key required"}, 401)
        now = time.monotonic()
        while requests and requests[0] < now - 60:
            requests.popleft()
        if len(requests) >= 600:
            return JSONResponse({"detail": "Rate limit exceeded"}, 429)
        requests.append(now)
    response = await call_next(request)
    response.headers["X-Request-ID"] = uuid.uuid4().hex
    return response


app.add_middleware(
    CORSMiddleware, allow_origins=origins, allow_methods=["*"], allow_headers=["*"]
)


@app.exception_handler(ValueError)
async def invalid(request, exc):
    return JSONResponse({"detail": str(exc)[:250]}, 422)


prefix = "/api/v1"
app.include_router(router, prefix=prefix)
app.include_router(vision, prefix=prefix)
app.include_router(forecast, prefix=prefix)
app.include_router(analysis, prefix=prefix)
app.include_router(graphs, prefix=prefix)
app.include_router(serving, prefix=prefix)


@app.get(prefix + "/health")
def health():
    return {"status": "ok"}


kinds = [
    "projects",
    "datasets",
    "jobs",
    "experiments",
    "pipelines",
    "models",
    "deployments",
    "monitoring",
]


@app.get(prefix + "/stats")
def stats():
    return {kind: len(listing(kind)) for kind in kinds}


def routes(kind):
    def many(project: str | None = None):
        return listing(kind, project)

    def one(id: str):
        return get(kind, id)

    app.get(prefix + "/" + kind, name="List " + kind)(many)
    app.get(prefix + "/" + kind + "/{id}", name="Read " + kind)(one)


for kind in kinds:
    routes(kind)
