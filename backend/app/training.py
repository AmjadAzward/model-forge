import time

import numpy as np
import optuna
from sklearn import metrics as m
from sklearn.inspection import permutation_importance
from sklearn.model_selection import (
    GroupKFold,
    GroupShuffleSplit,
    KFold,
    StratifiedKFold,
    TimeSeriesSplit,
    cross_val_score,
    train_test_split,
)
from sklearn.pipeline import make_pipeline

from .algorithms import estimator, features, inputs, library


def split(x, y, c, df):
    idx = np.arange(len(x))
    cls = c.task == "classification"
    if c.group:
        groups = df.loc[x.index, c.group]
        train, test = next(
            GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=c.seed).split(
                x, y, groups
            )
        )
        cv = GroupKFold(c.folds).split(train, groups=groups.iloc[train])
    elif c.chronological:
        train, test = train_test_split(idx, test_size=0.2, shuffle=False)
        cv = TimeSeriesSplit(c.folds).split(train)
    else:
        train, test = train_test_split(
            idx, test_size=0.2, random_state=c.seed, stratify=y if cls else None
        )
        cv = (StratifiedKFold if cls else KFold)(
            c.folds, shuffle=True, random_state=c.seed
        ).split(train, y.iloc[train])
    return train, test, list(cv)


def evaluate(model, x, y, cls, seed):
    pred = model.predict(x)
    if cls:
        labels = np.unique(np.concatenate([np.asarray(y), pred]))
        result = dict(
            accuracy=m.accuracy_score(y, pred),
            f1=m.f1_score(y, pred, average="weighted", zero_division=0),
            confusion=m.confusion_matrix(y, pred, labels=labels).tolist(),
            labels=labels.tolist(),
            report=m.classification_report(y, pred, output_dict=True, zero_division=0),
        )
        if (
            len(labels) == 2
            and hasattr(model, "predict_proba")
            and y.nunique() == 2
            and len(model.classes_) == 2
        ):
            result["roc_auc"] = m.roc_auc_score(y, model.predict_proba(x)[:, 1])
    else:
        result = dict(
            mae=m.mean_absolute_error(y, pred),
            rmse=m.root_mean_squared_error(y, pred),
            r2=m.r2_score(y, pred),
            residuals=(y - pred).tolist()[:100],
        )
    importance = permutation_importance(
        model, x, y, random_state=seed, n_repeats=3, max_samples=min(len(x), 500)
    )
    result["importance"] = dict(zip(x.columns, importance.importances_mean.tolist()))
    return result


def train(df, c, progress):
    x, y = inputs(df, c)
    if len(x) < 12:
        raise ValueError("Provide at least 12 usable rows")
    names = c.algorithms or list(library[c.task])[: (5 if y is not None else 1)]
    if any(n not in library[c.task] for n in names):
        raise ValueError("Incompatible estimator")
    base = features(x, c)
    if y is None:
        name = names[0]
        z = base.fit_transform(x)
        alg = estimator(c, name)
        labels = (
            alg.fit_predict(z) if hasattr(alg, "fit_predict") else alg.fit(z).predict(z)
        )
        values, counts = np.unique(labels, return_counts=True)
        result = {
            "counts": dict(zip(map(str, values), counts.tolist())),
            "assignments": labels.tolist()[:200],
        }
        if c.task == "clustering" and 1 < len(values) < len(x):
            result.update(
                silhouette=m.silhouette_score(
                    z, labels, sample_size=3000, random_state=c.seed
                ),
                davies_bouldin=m.davies_bouldin_score(z, labels),
            )
        if name == "Birch":
            # Birch predicts the label of the nearest fitted subcluster.
            from sklearn.neighbors import KNeighborsClassifier

            predictor = KNeighborsClassifier(n_neighbors=1, algorithm="brute").fit(
                alg.subcluster_centers_, alg.subcluster_labels_
            )
            if not np.array_equal(predictor.predict(z), labels):
                raise ValueError("Cannot reproduce Birch subcluster predictions")
            alg = predictor
        return make_pipeline(base, alg), dict(
            name=name, metrics=result, trials=[], test=[]
        )
    cls = c.task == "classification"
    if cls and y.nunique() > 100:
        raise ValueError("Over 100 classes. Check the target or select regression")
    train_idx, test, cv = split(x, y, c, df)
    xt, yt = x.iloc[train_idx], y.iloc[train_idx]
    metric = (
        ("accuracy" if cls else "neg_mean_absolute_error")
        if c.metric == "auto"
        else c.metric
    )
    if cls != (metric in ("accuracy", "f1_weighted", "balanced_accuracy")):
        raise ValueError("Choose a compatible metric")
    sampler = (
        optuna.samplers.TPESampler
        if c.search == "tpe"
        else optuna.samplers.RandomSampler
    )
    study = optuna.create_study(direction="maximize", sampler=sampler(seed=c.seed))
    for name in names:
        study.enqueue_trial({"algorithm": name})
    trials = []

    def objective(t):
        name = t.suggest_categorical("algorithm", names)
        model = make_pipeline(base, estimator(c, name, t))
        row = dict(name=name, params=t.params, number=t.number)
        start = time.monotonic()
        try:
            scores = cross_val_score(
                model, xt, yt, scoring=metric, cv=cv, error_score="raise"
            )
            if not np.isfinite(scores).all():
                raise ValueError("Undefined CV metric")
            row.update(
                score=float(scores.mean()), std=float(scores.std()), status="complete"
            )
            return row["score"]
        except Exception as exc:
            row.update(status="failed", error=str(exc)[:180])
            raise ValueError("Candidate failed") from exc
        finally:
            row["seconds"] = time.monotonic() - start
            trials.append(row)
            progress(trials)

    study.optimize(
        objective, n_trials=c.trials, timeout=c.seconds * 0.7, catch=(ValueError,)
    )
    if not any(t["status"] == "complete" for t in trials):
        raise ValueError(trials[0]["error"])
    best = study.best_trial
    name = best.params["algorithm"]
    model = make_pipeline(base, estimator(c, name, best)).fit(xt, yt)
    result = evaluate(model, x.iloc[test], y.iloc[test], cls, c.seed)
    return model, dict(
        name=name,
        metric=metric,
        metrics=result,
        trials=sorted(trials, key=lambda t: t.get("score", -np.inf), reverse=True),
        test=x.index[test].tolist(),
        train_rows=len(xt),
    )
