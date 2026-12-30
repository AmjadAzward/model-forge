import os
import tempfile
import time

import pandas as pd
from fastapi.testclient import TestClient
from skops.io import loads

os.environ["FORGE_HOME"] = tempfile.mkdtemp()
os.environ.pop("DATABASE_URL", None)
from app.main import app  # noqa: E402


def test_lifecycle(monkeypatch):
    with TestClient(app, base_url="http://testserver/api/v1/") as c:

        def post(path, **kwargs):
            response = c.post(path, json=kwargs)
            assert response.is_success, response.text
            return response.json()

        p = post("projects", name="test")["id"]
        d = post(f"projects/{p}/sample")["id"]
        assert c.get(f"datasets/{d}/profile").json()["columns"][0]["count"] == 300
        assert (
            c.post(
                "datasets/upload", data={"project": p}, files={"file": ("x.exe", b"xx")}
            ).status_code
            == 422
        )
        j = post("automl", dataset=d, target="label")
        for _ in range(240):
            j = c.get("jobs/" + j["id"]).json()
            if j["status"] not in ("queued", "running"):
                break
            time.sleep(0.5)
        assert j["status"] == "complete", j.get("error")
        eid = j["experiment"]
        e = c.get("experiments/" + eid).json()
        print(e["name"], e["metrics"], e["trials"])
        assert len(e["test"]) == 60 and len(e["trials"]) == 4
        assert post("explainability", experiment=eid)
        m = post("models/register", experiment=eid, name="test")["id"]
        base = "deployments/" + post("deployments", model=m)["id"]
        rows = c.get(base + "/schema").json()["example"]
        pred = post(base + "/predict", rows=rows)
        model = loads(
            c.post("models/" + m + "/export").content,
            trusted=["numpy.dtype", "sklearn.tree._tree.Tree"],
        )
        assert model.predict(pd.DataFrame(rows)).tolist() == pred["predictions"]
        assert c.post(base + "/predict", json={"rows": [{}]}).status_code == 422
        assert len(c.get("monitoring").json()) == 2
        m2 = post("models/register", experiment=eid, name="test")
        assert m2["version"] == 2
        post("deployments", model=m2["id"], replace=base.split("/")[1])
        assert post(base + "/rollback")["model"] == m
        assert post("monitoring/drift", reference=d, current=d)["report"][0]["ks"] == 0
        j = post("training", dataset=d, target="label")
        assert post("jobs/" + j["id"] + "/cancel")["status"] == "cancelled"
        monkeypatch.setenv("FORGE_KEY", "test")
        assert c.get("projects").status_code == 401
        assert c.get("projects", headers={"x-api-key": "test"}).is_success
