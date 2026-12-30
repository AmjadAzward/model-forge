import numpy as np
import pandas as pd
from fastapi import APIRouter
from pydantic import BaseModel, Field
from sklearn.linear_model import Ridge

from .data import frame
from .store import get

router = APIRouter()


class Forecast(BaseModel):
    dataset: str
    timestamp: str
    target: str
    horizon: int = Field(7, ge=1, le=180)
    period: int = Field(7, ge=1, le=365)


def forecast(values, period, horizon):
    s = pd.Series(values)
    design = pd.DataFrame(
        {
            "lag": s.shift(),
            "seasonal": s.shift(period),
            "average": s.shift().rolling(period).mean(),
        }
    ).dropna()
    model = Ridge().fit(design.values, s.loc[design.index])
    history = list(values)
    for _ in range(horizon):
        window = history[-period:]
        history.append(
            float(model.predict([[window[-1], window[0], np.mean(window)]])[0])
        )
    return {
        "naive": [float(values[-1])] * horizon,
        "seasonal": np.resize(values[-period:], horizon).tolist(),
        "moving_average": [float(np.mean(values[-period:]))] * horizon,
        "ridge": history[-horizon:],
    }


@router.post("/forecast")
def run(c: Forecast):
    df = frame(get("datasets", c.dataset))
    if c.timestamp == c.target or not {c.timestamp, c.target} <= set(df):
        raise ValueError("Select separate date and value columns")
    if len(df) < c.horizon + c.period * 2 + 3:
        raise ValueError(
            "Need at least two periods and three rows before the test window"
        )
    dates = pd.to_datetime(df[c.timestamp], utc=True, errors="coerce")
    series = pd.Series(df[c.target].astype(float).values, index=dates).sort_index()
    freq = pd.infer_freq(series.index)
    if dates.isna().any() or series.isna().any() or not freq:
        raise ValueError(
            "Use regular timestamps with no gaps, missing values or duplicates"
        )
    h = c.horizon
    predictions = forecast(series.values[:-h], c.period, h)
    actual = series.values[-h:]
    metrics = []
    for name, values in predictions.items():
        diff = actual - values
        metrics.append(
            {
                "name": name,
                "mae": float(np.abs(diff).mean()),
                "rmse": float(np.sqrt(np.mean(diff**2))),
            }
        )
    future = forecast(series.values, c.period, h)
    index = pd.date_range(series.index[-1], periods=h + 1, freq=freq)[1:]
    return {
        "frequency": freq,
        "backtest": metrics,
        "future": [
            {"timestamp": str(t), **{k: v[i] for k, v in future.items()}}
            for i, t in enumerate(index)
        ],
    }
