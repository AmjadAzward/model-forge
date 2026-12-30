from io import BytesIO
from zipfile import ZipFile

import numpy as np
import torch
from sklearn.metrics import accuracy_score, confusion_matrix, mean_absolute_error
from sklearn.model_selection import train_test_split
from skops.io import dumps, loads
from torch import nn

from .algorithms import features, inputs
from .vision import pixels


def network(c, width, outputs):
    activation = getattr(nn, c.activation)
    layers = []
    if c.network == "cnn":
        layers = [
            nn.Unflatten(1, (1, 16, 16)),
            nn.Conv2d(1, 8, 3, padding=1),
            activation(),
            nn.MaxPool2d(2),
            nn.Conv2d(8, 16, 3, padding=1),
            activation(),
            nn.AdaptiveAvgPool2d(4),
            nn.Flatten(),
        ]
        width = 256
    layers.extend(
        [
            nn.Linear(width, c.hidden),
            activation(),
            nn.Dropout(c.dropout),
            nn.Linear(c.hidden, outputs),
        ]
    )
    return nn.Sequential(*layers)


def fit(df, c, progress):
    torch.manual_seed(c.seed)
    torch.set_num_threads(1)
    cls = c.task == "classification"
    if c.task not in ("classification", "regression") or c.group or c.chronological:
        raise ValueError("Neural training requires independent supervised rows")
    x, y = inputs(df, c)
    if c.network == "cnn" and (list(x) != pixels or not cls):
        raise ValueError("CNN requires a ModelForge image dataset")
    if cls and not 2 <= y.nunique() <= 100:
        raise ValueError("Expected 2–100 classes")
    labels, target = (
        np.unique(y, return_inverse=True) if cls else (np.array([]), y.to_numpy(float))
    )
    tr, te = train_test_split(
        np.arange(len(x)),
        random_state=c.seed,
        test_size=0.2,
        stratify=target if cls else None,
    )
    tr, val = train_test_split(
        tr, random_state=c.seed, test_size=0.2, stratify=target[tr] if cls else None
    )
    pipe = features(x, c).fit(x.iloc[tr]) if c.network == "mlp" else None
    z = torch.tensor(pipe.transform(x) if pipe else x.to_numpy(), dtype=torch.float32)
    actual = torch.tensor(target, dtype=torch.long if cls else torch.float32)
    if not cls:
        actual = actual[:, None]
    net = network(c, z.shape[1], len(labels) or 1)
    loss = nn.CrossEntropyLoss() if cls else nn.MSELoss()
    opt = getattr(torch.optim, c.optimizer)(net.parameters(), lr=c.lr)
    best = float("inf")
    history = []
    checkpoint = None
    for epoch in range(c.epochs):
        net.train()
        total = 0
        for idx in torch.tensor(tr)[torch.randperm(len(tr))].split(c.batch):
            opt.zero_grad()
            xb = z[idx]
            if c.network == "cnn" and c.flip and torch.rand(1).item() < 0.5:
                xb = xb.reshape(-1, 16, 16).flip(2).flatten(1)
            value = loss(net(xb), actual[idx])
            value.backward()
            opt.step()
            total += value.item() * len(idx)
        net.eval()
        with torch.no_grad():
            score = loss(net(z[val]), actual[val]).item()
        if not np.isfinite([score, total]).all():
            raise ValueError("Non-finite loss")
        history.append(
            {
                "epoch": epoch + 1,
                "train_loss": total / len(tr),
                "validation_loss": score,
            }
        )
        progress(history)
        if score < best:
            best = score
            best_epoch = epoch
            checkpoint = BytesIO()
            torch.save(net.state_dict(), checkpoint)
        elif epoch - best_epoch >= c.patience:
            break
    checkpoint.seek(0)
    net.load_state_dict(torch.load(checkpoint, weights_only=True))
    with torch.no_grad():
        out = net(z[te])
    if cls:
        pred = out.argmax(1).numpy()
        metrics = {
            "accuracy": accuracy_score(target[te], pred),
            "confusion": confusion_matrix(target[te], pred).tolist(),
        }
    else:
        metrics = {"mae": mean_absolute_error(target[te], out.numpy().ravel())}
    buf = BytesIO()
    with ZipFile(buf, "w") as archive:
        archive.writestr("weights.pt", checkpoint.getvalue())
        if pipe:
            archive.writestr("features.skops", dumps(pipe))
    return buf.getvalue(), dict(
        name="PyTorch " + c.network.upper(),
        metrics=metrics,
        width=z.shape[1],
        labels=labels.tolist(),
        epochs=history,
        best_epoch=best_epoch + 1,
        parameters=sum(p.numel() for p in net.parameters()),
        trials=[],
        test=x.index[te].tolist(),
        features=list(x),
        predictable=True,
    )


class Predictor:
    def __init__(self, c, exp, raw):
        self.labels = np.asarray(exp["labels"])
        self.net = network(c, exp["width"], len(self.labels) or 1)
        with ZipFile(BytesIO(raw)) as archive:
            self.net.load_state_dict(
                torch.load(
                    BytesIO(archive.read("weights.pt")),
                    map_location="cpu",
                    weights_only=True,
                )
            )
            self.pipe = (
                loads(archive.read("features.skops"), trusted=["numpy.dtype"])
                if c.network == "mlp"
                else None
            )
        self.net.eval()

    def predict(self, x):
        z = self.pipe.transform(x) if self.pipe else x.to_numpy()
        with torch.no_grad():
            out = self.net(torch.tensor(z, dtype=torch.float32))
        return (
            self.labels[out.argmax(1).numpy()]
            if len(self.labels)
            else out.numpy().ravel()
        )
