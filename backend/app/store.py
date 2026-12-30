import hashlib
import os
import uuid
from datetime import UTC, datetime
from pathlib import Path

from fastapi import HTTPException
from sqlalchemy import JSON, Column, MetaData, String, Table, create_engine, select

root = Path(os.getenv("FORGE_HOME", "storage")).resolve()
root.mkdir(exist_ok=True, parents=True, mode=0o700)
db = create_engine(os.getenv("DATABASE_URL", f"sqlite:///{root}/forge.db"))
meta = MetaData()
records = Table(
    "records",
    meta,
    Column("id", String, primary_key=True),
    Column("kind", String, index=True),
    Column("project", String, index=True),
    Column("created", String),
    Column("updated", String),
    Column("data", JSON),
)


def now():
    return datetime.now(UTC).isoformat()


def unpack(row):
    return {
        **row.data,
        "id": row.id,
        "project": row.project,
        "created": row.created,
        "updated": row.updated,
    }


def get(kind: str, id: str):
    with db.connect() as c:
        row = c.execute(select(records).filter_by(kind=kind, id=id)).first()
        if not row:
            raise HTTPException(404, f"Unknown {kind}")
        return unpack(row)


def listing(kind: str, project: str | None = None):
    query = select(records).filter_by(kind=kind)
    if project:
        query = query.filter_by(project=project)
    with db.connect() as c:
        return [
            unpack(row) for row in c.execute(query.order_by(records.c.created.desc()))
        ]


def create(kind: str, project: str = "", **data):
    if project:
        get("projects", project)
    id = uuid.uuid4().hex
    with db.begin() as c:
        c.execute(
            records.insert().values(
                kind=kind,
                id=id,
                project=project,
                created=now(),
                updated=now(),
                data=data,
            )
        )
    return get(kind, id)


def update(kind: str, id: str, **changes):
    with db.begin() as c:
        if db.dialect.name == "sqlite":
            c.exec_driver_sql("BEGIN IMMEDIATE")
        row = c.execute(
            select(records).filter_by(kind=kind, id=id).with_for_update()
        ).one()
        if kind == "jobs" and row.data["status"] in {"cancelled", "failed", "complete"}:
            return unpack(row)
        c.execute(
            records.update()
            .filter_by(id=id)
            .values(data={**row.data, **changes}, updated=now())
        )
    return get(kind, id)


def remove(kind: str, id: str):
    row = get(kind, id)
    with db.begin() as c:
        c.execute(records.delete().filter_by(id=id))
    if "file" in row:
        (root / row["file"]).unlink(missing_ok=True)
    return {"deleted": id}


def artifact(content: bytes, suffix: str):
    name = uuid.uuid4().hex + suffix
    (root / name).write_bytes(content)
    return dict(file=name, sha256=hashlib.sha256(content).hexdigest())


def checked(row):
    data = (root / row["file"]).read_bytes()
    if hashlib.sha256(data).hexdigest() != row["sha256"]:
        raise HTTPException(409, "Artifact integrity check failed")
    return data
