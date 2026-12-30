import os
import subprocess
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import psutil

from .store import artifact, create, get, listing, update

pool = ThreadPoolExecutor(max_workers=int(os.getenv("FORGE_WORKERS", "1")))
lock = threading.Lock()


def run(id: str):
    from skops.io import dumps

    from .algorithms import Config, inputs
    from .data import frame
    from .training import train

    try:
        job = get("jobs", id)
        c = Config(**job["config"])
        data = frame(get("datasets", c.dataset))
        if c.network != "none":
            from .deep import fit

            content, report = fit(
                data, c, lambda history: update("jobs", id, epochs=history)
            )
            blob = artifact(content, ".zip")
        else:
            model, report = train(
                data, c, lambda trials: update("jobs", id, trials=trials)
            )
            x, _ = inputs(data, c)
            report.update(features=list(x), predictable=hasattr(model, "predict"))
            blob = artifact(dumps(model), ".skops")
        with open(os.environ["FORGE_RESULT"], "w") as out:
            import json

            json.dump({**report, **blob}, out, allow_nan=False)
    except Exception as exc:
        update("jobs", id, error=str(exc)[:300])
        sys.exit(1)


def execute(id):
    import json
    import tempfile

    with lock:
        job = get("jobs", id)
        if job["status"] != "queued":
            return
        update("jobs", id, status="running")
    start = time.monotonic()
    try:
        with tempfile.NamedTemporaryFile() as f:
            env = dict(
                os.environ,
                PYTHONPATH=str(Path(__file__).resolve().parents[1])
                + os.pathsep
                + os.environ.get("PYTHONPATH", ""),
                FORGE_RESULT=f.name,
                OMP_NUM_THREADS="1",
                OPENBLAS_NUM_THREADS="1",
                MKL_NUM_THREADS="1",
                VECLIB_MAXIMUM_THREADS="1",
            )
            p = subprocess.Popen(
                [sys.executable, "-m", "app.worker", id],
                env=env,
                stderr=subprocess.DEVNULL,
            )
            try:
                while p.poll() is None:
                    if get("jobs", id)["status"] == "cancelled":
                        return
                    if time.monotonic() - start > job["config"]["seconds"]:
                        raise TimeoutError("Time limit exceeded")
                    if (
                        psutil.Process(p.pid).memory_info().rss
                        > int(os.getenv("FORGE_MEMORY_MB", "1500")) * 1024**2
                    ):
                        raise MemoryError("Memory limit exceeded")
                    time.sleep(0.25)
                if p.returncode:
                    raise ValueError(
                        get("jobs", id).get("error", "Training process exited")
                    )
                result = json.load(f)
            finally:
                if p.poll() is None:
                    p.kill()
                p.wait()
        with lock:
            if get("jobs", id)["status"] == "cancelled":
                return
            exp = create(
                "experiments",
                job["project"],
                job=id,
                config=job["config"],
                duration=time.monotonic() - start,
                **result,
            )
            update("jobs", id, status="complete", experiment=exp["id"])
    except Exception as exc:
        with lock:
            if get("jobs", id)["status"] != "cancelled":
                update("jobs", id, status="failed", error=str(exc)[:300])


def submit(config):
    project = get("datasets", config.dataset)["project"]
    job = create(
        "jobs", project, config=config.model_dump(), status="queued", trials=[]
    )
    if os.getenv("FORGE_BROKER"):
        from .queue_worker import dispatch

        try:
            dispatch.apply_async(args=[job["id"]], retry=False)
        except Exception:
            return update(
                "jobs", job["id"], status="failed", error="Training broker unavailable"
            )
    else:
        pool.submit(execute, job["id"])
    return job


def recover():
    if os.getenv("FORGE_BROKER"):
        return
    for job in listing("jobs"):
        if job["status"] in ("queued", "running"):
            update(
                "jobs",
                job["id"],
                status="failed",
                error="Worker interrupted. Retry to resume.",
            )


if __name__ == "__main__":
    run(sys.argv[1])
