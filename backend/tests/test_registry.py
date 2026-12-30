import numpy as np
import pandas as pd
import pytest
from sklearn.datasets import make_classification
from skops.io import dumps
from threadpoolctl import threadpool_limits

from app import store
from app.algorithms import Config, library
from app.serving import load
from app.training import train


@pytest.mark.parametrize(
    "task,name", [(t, n) for t, models in library.items() for n in models]
)
def test_round_trip(task, name, tmp_path, monkeypatch):
    monkeypatch.setattr(store, "root", tmp_path)
    data, labels = make_classification(n_samples=100, n_features=5, random_state=42)
    x = pd.DataFrame(data, columns=list("abcde"))
    df = x.assign(label=labels) if task in ("classification", "regression") else x
    c = Config(
        dataset="x", task=task, algorithms=[name], target="label", trials=1, folds=2
    )
    with threadpool_limits(limits=1):
        model, report = train(df, c, lambda _: None)
        artifact = store.artifact(dumps(model), ".skops")
        if name in ("DBSCAN", "AgglomerativeClustering"):
            assert not hasattr(model, "predict")
            return
        restored = load({**artifact, "name": report["name"]})
        np.testing.assert_allclose(model.predict(x), restored.predict(x))
