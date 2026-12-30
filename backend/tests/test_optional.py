from io import BytesIO
from zipfile import ZipFile

import numpy as np
import pandas as pd
import pytest

from app.algorithms import Config
from app.forecast import forecast
from app.vision import images


def test_forecast():
    assert forecast(np.arange(40), 4, 3)["seasonal"] == [36, 37, 38]


def test_traversal():
    buf = BytesIO()
    with ZipFile(buf, "w") as z:
        z.writestr("../bad.png", "x")
    with pytest.raises(ValueError):
        images(buf.getvalue())


@pytest.mark.parametrize("network", ["cnn", "mlp"])
def test_checkpoint(network):
    pytest.importorskip("torch")
    from PIL import Image

    from app.deep import Predictor, fit

    if network == "cnn":
        buf = BytesIO()
        with ZipFile(buf, "w") as z:
            for i in range(40):
                f = BytesIO()
                Image.new("L", (20, 20), color=i % 2 * 255).save(f, format="PNG")
                z.writestr(f"{i % 2}/{i}.png", f.getvalue())
        df = images(buf.getvalue())
    else:
        df = pd.DataFrame({"x": np.arange(40), "label": [0, 1] * 20})
    c = Config(dataset="example", target="label", network=network, epochs=3)
    raw, result = fit(df, c, lambda h: None)
    assert len(result["epochs"]) == 3
    assert result["test"] and 1 <= result["best_epoch"] <= 3
    sample = df.drop(columns=["label"]).iloc[result["test"]]
    pred = Predictor(c, result, raw).predict(sample)
    assert (
        np.mean(pred == df.label.iloc[result["test"]]) == result["metrics"]["accuracy"]
    )
