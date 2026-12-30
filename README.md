# ModelForge

**From raw data to intelligent models.**

ModelForge is a single-user machine learning workspace. Upload tables, inspect quality, compare cross-validated pipelines, then register and serve the selected model on your machine. See [implementation status](STATUS.md) for coverage of the [product specification](info.md).

![ModelForge experiment showing four validation scores and held-out metrics](docs/experiment.png)

## Start locally

Use uv, Node.js 24, npm and Make. Python 3.12 is selected by setup. The local profile runs on CPU with SQLite. It has been exercised on an 8 GB Apple silicon Mac.

```sh
make setup
make dev
```

Open [ModelForge](http://localhost:3000) and choose **Try synthetic data**. Select **Configure AutoML**, leave the target set to **label**, then click **Start training**. Open results from Jobs. Register the model, choose Deploy in Models and click Load example → Predict. Monitoring shows the request and elapsed time. Alternatively run `make train-demo` in a second shell.

Run `make deep` before starting the API for optional PyTorch support. For a local Docker stack, copy .env.example to .env, set POSTGRES_PASSWORD and run `make docker-up`. Read the [installation and deployment guide](docs/deployment.md) before use.

## Architecture

```mermaid
flowchart LR
  UI[Next.js] --> API[FastAPI]
  SDK[Python client and CLI] --> API
  API --> DB[(SQLite or PostgreSQL)]
  API --> Q[Local executor or Redis and Celery]
  Q --> W[CPU training subprocess]
  W --> DB
  W --> F[(Parquet and model files)]
  F --> API
  API --> P[Prediction and monitoring]
```

| Directory | Contents |
| --- | --- |
| frontend/app | TypeScript workspace, React Flow graph, charts and studio controls |
| backend/app | Persistence, profiling, training, forecasting, inference and monitoring |
| backend/tests | Data processing, engine and API integration tests |
| sdk/modelforge | Python client and CLI |
| docs | Workflows, hosting, API recipes and a browser screenshot |
| .github/workflows | Checks for the lightweight app and Compose stack |

## Model families

- Classification and regression include dummy baselines, linear models, trees, forests, boosting, nearest neighbors, support vector machines and MLPs. Text features use TF-IDF.
- Clustering includes K-Means, MiniBatch K-Means, DBSCAN, agglomerative clustering, Gaussian mixtures and Birch. Anomaly detection includes Isolation Forest, Local Outlier Factor and One-Class SVM.
- Forecasting compares naive, seasonal, moving average and lagged Ridge models. Optional PyTorch training supports a tabular MLP and a small grayscale CNN.
- The [algorithm endpoint](http://127.0.0.1:8000/api/v1/algorithms) lists the scikit-learn registry. Serving requires a compatible saved estimator.

## Measured example

On 300 synthetic binary classification rows generated with scikit-learn and seed 42, four default candidates used three-fold cross-validation on 240 rows. Random forest ranked first with 93.75% mean validation accuracy. It classified 59 of 60 held-out rows correctly. The weighted F1 was 0.98333 and ROC AUC was 0.96778. These results describe this synthetic example only.

## Guides

- [Data preparation, AutoML, pipelines, neural models and monitoring](docs/workflows.md)
- [REST, Python, CLI and artifact formats](docs/api.md)
- [Manual installation, Docker, configuration and troubleshooting](docs/deployment.md)
- [Security and retention](SECURITY.md)
- [Development and tests](CONTRIBUTING.md)

## License

Original code by Amjad Azward is released under the [MIT License](LICENSE). The GitHub repository is private. Third-party packages retain their own licenses. The built-in demo is generated locally with sklearn.datasets.make_classification. No external dataset is bundled.
