import numpy as np
import pandas as pd
import pytest

from app.algorithms import Config, features, inputs
from app.data import parse
from app.training import split, train


@pytest.mark.parametrize(
    "task,algorithm",
    [
        ("regression", "Ridge"),
        ("clustering", "KMeans"),
        ("anomaly", "IsolationForest"),
        ("classification", "LogisticRegression"),
    ],
)
def test_training(task, algorithm):
    df = pd.DataFrame(
        {
            "x": np.arange(80),
            "cat": ["a", "b"] * 40,
            "words": ["sunny day", "rainy day"] * 40,
            "y": [0, 1] * 40,
        }
    )
    c = Config(
        dataset="example",
        target="y",
        task=task,
        algorithms=[algorithm],
        trials=1,
        text="words",
    )
    model, r = train(df, c, lambda _: None)
    x, _ = inputs(df, c)
    assert len(model.predict(x)) == 80
    assert r["metrics"]
    if task == "classification":
        assert r["metrics"]["accuracy"] == 1


def test_fit_boundaries():
    df = pd.DataFrame(
        {
            "x": np.arange(100, dtype=float),
            "cat": ["a"] * 80 + ["unknown"] * 20,
            "y": np.arange(100),
        }
    )
    df.loc[0, "x"] = np.nan
    c = Config(dataset="example", target="y", task="regression", chronological=True)
    x, y = inputs(df, c)
    tr, te, cv = split(x, y, c, df)
    assert max(tr) < min(te) and "y" not in x
    for a, b in cv:
        assert max(a) < min(b)
        transform = features(x, c).fit(x.iloc[a])
        assert (
            transform[0].named_transformers_["numbers"][0].statistics_[0]
            == x.iloc[a].x.median()
        )
        assert np.isfinite(transform.transform(x.iloc[te])).all()


@pytest.mark.parametrize(
    "name,raw",
    [("x.csv", b"x,y\n1,2"), ("x.tsv", b"x\ty\n1\t2"), ("x.jsonl", b'{"x":1,"y":2}')],
)
def test_format(name, raw):
    assert parse(raw, name).shape == (1, 2)
