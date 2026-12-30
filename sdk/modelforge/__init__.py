"""ModelForge client and command line entry point."""

import argparse
import json
import os
import time
from pathlib import Path

import httpx


class Client:
    def __init__(self, url=None, key=None):
        self.http = httpx.Client(
            base_url=url or os.getenv("FORGE_API", "http://127.0.0.1:8000/api/v1/"),
            headers={"X-API-Key": key or os.getenv("FORGE_KEY", "")},
            timeout=60,
        )

    def request(self, path: str, data=None, **kwargs):
        response = self.http.request(
            "GET" if data is None else "POST",
            path,
            data=data if kwargs else None,
            json=None if kwargs else data,
            **kwargs,
        )
        response.raise_for_status()
        return response.json()

    def project(self, name: str):
        return self.request("projects", {"name": name})

    def upload(self, project: str, path: str):
        with Path(path).open("rb") as file:
            return self.request(
                "datasets/upload",
                {"project": project},
                files={"file": (Path(path).name, file)},
            )

    def train(self, dataset: str, target: str = "", **options):
        return self.request("training", dict(dataset=dataset, target=target, **options))

    def job(self, id: str):
        return self.request("jobs/" + id)

    def models(self):
        return self.request("models")

    def results(self, id: str):
        return self.request("experiments/" + id)

    def predict(self, deployment: str, rows: list):
        return self.request(f"deployments/{deployment}/predict", {"rows": rows})

    def seed(self, train=False):
        project = self.project("Synthetic classification")
        data = self.request("projects/" + project["id"] + "/sample", {})
        if not train:
            return data
        job = self.train(data["id"], "label")
        while job["status"] in ("queued", "running"):
            time.sleep(1)
            job = self.job(job["id"])
        if job["status"] != "complete":
            raise RuntimeError(job)
        return self.results(job["experiment"])


def cli():
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="command", required=True)
    for command, args in {
        "seed": [],
        "train-demo": [],
        "projects": [],
        "models": [],
        "create": ["name"],
        "upload": ["project", "path"],
        "train": ["dataset", "target"],
        "job": ["id"],
        "results": ["id"],
        "predict": ["deployment", "path"],
    }.items():
        command_parser = sub.add_parser(command)
        for arg in args:
            command_parser.add_argument(arg)
    a = parser.parse_args()
    c = Client()
    match a.command:
        case "seed" | "train-demo":
            r = c.seed(a.command == "train-demo")
        case "create":
            r = c.project(a.name)
        case "upload":
            r = c.upload(a.project, a.path)
        case "train":
            r = c.train(a.dataset, a.target)
        case "predict":
            r = c.predict(a.deployment, json.loads(Path(a.path).read_text()))
        case "job":
            r = c.job(a.id)
        case "results":
            r = c.results(a.id)
        case _:
            r = c.request(a.command)
    print(json.dumps(r, indent=2))
