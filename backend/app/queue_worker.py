import os

from celery import Celery

from .worker import execute

queue = Celery("modelforge", broker=os.environ["FORGE_BROKER"])
queue.conf.update(
    accept_content=["json"], worker_prefetch_multiplier=1, task_ignore_result=True
)
dispatch = queue.task(name="modelforge.train")(execute)
