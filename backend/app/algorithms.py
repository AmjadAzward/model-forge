from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from sklearn import (
    cluster,
    dummy,
    mixture,
    naive_bayes,
    neighbors,
    neural_network,
    svm,
    tree,
)
from sklearn import ensemble as e
from sklearn import linear_model as lm
from sklearn.compose import ColumnTransformer
from sklearn.decomposition import PCA
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.feature_selection import VarianceThreshold
from sklearn.impute import SimpleImputer
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import (
    MinMaxScaler,
    OneHotEncoder,
    OrdinalEncoder,
    PolynomialFeatures,
    RobustScaler,
    StandardScaler,
)


def registry(*classes):
    return {c.__name__: c for c in classes}


library = {
    "classification": registry(
        dummy.DummyClassifier,
        lm.LogisticRegression,
        tree.DecisionTreeClassifier,
        e.RandomForestClassifier,
        e.ExtraTreesClassifier,
        e.GradientBoostingClassifier,
        e.HistGradientBoostingClassifier,
        e.AdaBoostClassifier,
        svm.SVC,
        neighbors.KNeighborsClassifier,
        naive_bayes.GaussianNB,
        neural_network.MLPClassifier,
    ),
    "regression": registry(
        dummy.DummyRegressor,
        lm.LinearRegression,
        lm.Ridge,
        lm.Lasso,
        lm.ElasticNet,
        tree.DecisionTreeRegressor,
        e.RandomForestRegressor,
        e.ExtraTreesRegressor,
        e.GradientBoostingRegressor,
        e.HistGradientBoostingRegressor,
        svm.SVR,
        neighbors.KNeighborsRegressor,
        neural_network.MLPRegressor,
    ),
    "clustering": registry(
        cluster.KMeans,
        cluster.MiniBatchKMeans,
        cluster.DBSCAN,
        cluster.AgglomerativeClustering,
        mixture.GaussianMixture,
        cluster.Birch,
    ),
    "anomaly": registry(
        e.IsolationForest, neighbors.LocalOutlierFactor, svm.OneClassSVM
    ),
}


class Config(BaseModel):
    model_config = ConfigDict(extra="forbid")
    dataset: str
    target: str = ""
    task: Literal["classification", "regression", "clustering", "anomaly"] = (
        "classification"
    )
    algorithms: list[str] = Field(default_factory=list, max_length=16)
    exclude: list[str] = []
    text: str = ""
    group: str = ""
    chronological: bool = False
    metric: Literal[
        "auto",
        "accuracy",
        "f1_weighted",
        "balanced_accuracy",
        "r2",
        "neg_mean_absolute_error",
    ] = "auto"
    scale: Literal["standard", "robust", "minmax", "none"] = "standard"
    impute: Literal["mean", "median", "most_frequent"] = "median"
    encoding: Literal["onehot", "ordinal"] = "onehot"
    selection: Literal["none", "variance", "pca", "quadratic"] = "none"
    balanced: bool = False
    clusters: int = Field(3, ge=2, le=30)
    seed: int = Field(42, ge=0, le=2**31 - 1)
    folds: int = Field(3, ge=2, le=8)
    trials: int = Field(4, ge=1, le=30)
    seconds: int = Field(120, ge=10, le=900)
    network: Literal["none", "mlp", "cnn"] = "none"
    activation: Literal["ReLU", "GELU", "LeakyReLU", "Tanh", "Sigmoid"] = "ReLU"
    optimizer: Literal["Adam", "AdamW", "RMSprop", "SGD"] = "Adam"
    lr: float = Field(0.001, gt=0, le=1)
    dropout: float = Field(0.1, ge=0, lt=1)
    hidden: int = Field(32, ge=2, le=512)
    epochs: int = Field(10, ge=1, le=200)
    batch: int = Field(32, ge=1, le=512)
    patience: int = Field(4, ge=1, le=50)
    flip: bool = False
    search: Literal["tpe", "random"] = "tpe"


def inputs(df, c):
    supervised = c.task in ("classification", "regression")
    if supervised and c.target not in df:
        raise ValueError("Choose a target")
    if c.group and (c.group not in df or c.group == c.target or c.chronological):
        raise ValueError("Invalid grouping")
    if supervised:
        df = df.dropna(subset=[c.target])
    x = df.drop(
        columns=list(
            set(
                c.exclude
                + ([c.target] if supervised else [])
                + ([c.group] if c.group else [])
            )
        )
    )
    if x.empty or (c.text and c.text not in x):
        raise ValueError("Check selected features")
    if c.text:
        x[c.text] = x[c.text].fillna("").astype(str)
    x = x.astype({k: object for k in x.select_dtypes(exclude="number")})
    x = x.where(x.notna(), float("nan"))
    return x, df[c.target] if supervised else None


def features(x, c):
    num = list(x.select_dtypes("number"))
    cats = [k for k in x if k not in num and k != c.text]
    scale = {
        "standard": StandardScaler(),
        "robust": RobustScaler(),
        "minmax": MinMaxScaler(),
        "none": "passthrough",
    }[c.scale]
    enc = (
        OneHotEncoder(handle_unknown="ignore", sparse_output=False, max_categories=32)
        if c.encoding == "onehot"
        else OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1)
    )
    width = (
        len(num)
        + len(cats) * (32 if c.encoding == "onehot" else 1)
        + (256 if c.text else 0)
    )
    if width * len(x) > 6000000 or (
        c.selection == "quadratic" and (width > 100 or width**2 * len(x) > 6000000)
    ):
        raise ValueError(
            "Feature expansion too large. Exclude columns or use ordinal encoding"
        )
    blocks = [
        ("numbers", make_pipeline(SimpleImputer(strategy=c.impute), scale), num),
        (
            "categories",
            make_pipeline(SimpleImputer(strategy="most_frequent"), enc),
            cats,
        ),
    ]
    if c.text:
        blocks.append(("text", TfidfVectorizer(max_features=256), c.text))
    return make_pipeline(
        ColumnTransformer(blocks, sparse_threshold=0),
        {
            "none": "passthrough",
            "pca": PCA(0.95),
            "variance": VarianceThreshold(),
            "quadratic": PolynomialFeatures(2, include_bias=False),
        }[c.selection],
    )


def estimator(c, name, trial=None):
    model = library[c.task][name]()
    defaults = model.get_params()
    params = {
        k: v
        for k, v in dict(
            random_state=c.seed,
            n_clusters=c.clusters,
            n_components=c.clusters,
            n_estimators=50,
            novelty=True,
        ).items()
        if k in defaults
    }
    if c.balanced and "class_weight" in defaults:
        params["class_weight"] = "balanced"
    if trial:
        for key, options in {
            "C": [0.1, 1.0, 10.0],
            "alpha": [0.001, 0.1, 1.0],
            "max_depth": [3, 6, 12, None],
            "n_neighbors": [3, 5, 9],
            "learning_rate": [0.03, 0.1, 0.3],
            "n_estimators": [30, 60, 90],
        }.items():
            if key in defaults and not isinstance(
                model, neural_network.MLPClassifier | neural_network.MLPRegressor
            ):
                params[key] = trial.suggest_categorical(name + "." + key, options)
    return model.set_params(**params)
