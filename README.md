<div align="center">

<a href="https://model-forge-three.vercel.app/"><img src="docs/assets/banner.svg" alt="ModelForge — From raw data to intelligent models" width="100%" /></a>

[**Try the live demo**](https://model-forge-three.vercel.app/) · [Local setup](#quick-start) · [Train your first model](#train-your-first-model) · [Workspace gallery](#workspace-gallery) · [Explore a result](#explore-a-result) · [**API and SDK**](docs/api.md) · [Deployment](docs/deployment.md)

[![Next.js 16](https://img.shields.io/badge/Next.js-16-101936?style=for-the-badge&logo=nextdotjs&logoColor=white)](frontend/app)
[![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](frontend/tsconfig.json)
[![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)](pyproject.toml)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.170-087A72?style=for-the-badge&logo=fastapi&logoColor=white)](backend/app/main.py)

[![scikit-learn](https://img.shields.io/badge/scikit--learn-1.7-285576?style=for-the-badge&logo=scikitlearn&logoColor=white)](backend/app/algorithms.py)
[![Optuna](https://img.shields.io/badge/Optuna-5.1-413B8C?style=for-the-badge)](backend/app/training.py)
[![Optional PyTorch](https://img.shields.io/badge/PyTorch-optional-BB432B?style=for-the-badge&logo=pytorch&logoColor=white)](backend/app/deep.py)
[![MIT license](https://img.shields.io/badge/License-MIT-087A72?style=for-the-badge)](LICENSE)

</div>

# ModelForge

**ModelForge** is a self-hosted machine learning workspace by [Amjad Azward](https://github.com/AmjadAzward). Upload a dataset, compare models on the same validation folds, and deploy the winner behind a prediction API. The saved model includes the preprocessing steps it learned during training.

The local setup runs on CPU with SQLite. You can try the entire workflow with generated data, inspect each trial, and make a prediction without creating a cloud account.

[![ModelForge dashboard with one dataset, one completed experiment, a registered model and an active deployment](docs/assets/dashboard.png)](docs/assets/dashboard.png)

## Try the browser demo

[Open the ModelForge classification lab](https://model-forge-three.vercel.app/lab). Compare logistic regression, nine nearest neighbors, a decision tree, a random forest and a linear SVM on 200 synthetic training points. Click the plot to score a new point, or adjust the class 1 threshold to see how the decision boundary moves.

The confusion matrix covers 50 separate test points. Select a nonempty cell to locate an example on the plot. Export the CSV to inspect all five scores, labels and predictions. Repeatedly adjusting the threshold using these same examples can bias your accuracy estimate.

The browser lab computes the ROC curve, learning curve and permutation importance locally. The learning curve uses nested training subsets and the same test rows. The SVM score is a sigmoid transform of the margin and is uncalibrated.

### Try a visual experiment

1. Select **Circle**, then compare the forest and logistic regression in **Model arena**. Red dots mark test errors.
2. Choose **Draw 1** and click in the outer region. Up to 100 added examples train all five classifiers. Use **Undo** or **Clear** to remove them. The synthetic test rows stay separate.
3. Drag the 3D surface. Switch to **Predict** and click the plot. The **Explain this point** card decomposes the class 1 score into its training average and exact two-input interventional SHAP contributions.
4. Move the epoch slider under **Neural network** to train a separate six-unit hidden layer and inspect its activations. This teaching model runs locally in JavaScript.
5. Download a PDF evaluation or test predictions in CSV. The **Dataset assistant** can check a separate CSV on your device and recommend a model with three-fold validation. It uses deterministic rules and measurements.

### Save a run and score a CSV

1. Open **Experiment library** in the [browser lab](https://model-forge-three.vercel.app/lab). Name and save up to 25 experiments in this browser. Use **Download run** for a portable JSON file. Open that file on another device to restore the seed, pattern, noise, drawn points, classifier, threshold and selected point. Models are refitted on load.
2. Below the confusion matrix, choose **Export training CSV** and **Export test inputs**. The first file includes your added points and labels. The second contains only the 50 test inputs.
3. In the [cloud workspace](https://model-forge-three.vercel.app/cloud), use the training file with **Train and save**. Cloud training creates its own validation split and standardizes features, so the fitted model can differ from the lab model.
4. Choose the test inputs under **Batch predictions** and click **Run batch**. Preview the first ten results or download the full CSV with predictions and class 1 scores. For your own inputs, use the template to match the model's feature names.

### Compare error costs and review mistakes

In the [browser lab](https://model-forge-three.vercel.app/lab), try setting the cost of a missed positive to 10 and a false alarm to 1. **Cost of mistakes** compares thresholds from 0.05 to 0.95 in steps of 0.05 on 100 independent synthetic validation points. Total cost is the number of false positives times their cost plus the number of false negatives times theirs. Apply a lower-cost threshold or download the table to compare alternatives.

**Review predictions** filters the 50 test points by outcome. Click a row number to move the crosshair to that point. Sort by distance from the threshold to find borderline decisions. The CSV includes every matching row, including those on other pages.

To evaluate a saved cloud model trained on the lab training CSV, choose **Export labeled test set**. In [Cloud workspace](https://model-forge-three.vercel.app/cloud), load that model, choose **Evaluate labeled rows** under Batch mode, and select the file. Use the same workflow with fresh labeled data from your own project. The browser separates labels before sending features for scoring. Adjusting the review threshold recomputes metrics locally and leaves the saved model unchanged.

### Private cloud workspace

Open [Cloud workspace](https://model-forge-three.vercel.app/cloud) with your owner or member key. Upload a numeric CSV with headers, 1–16 feature columns and a final 0/1 target column. Use 40–1,000 rows and files under 230 KB. Choose an algorithm and click **Train and save**. Use **Load saved models** to reopen a classifier and predict new rows. The hosted service uses an 80/20 seeded split and standardizes features using the training partition.

Members have separate libraries. Use **Share evaluation** to publish a summary by link, or download a private PDF. Read [account and sharing instructions](docs/api.md#membership-and-result-pages).

The [Vercel API](docs/api.md#vercel-cloud-api) supports these five classifiers. For the full Python AutoML engine, persistent experiment history, GPU capability detection and local workers, use the setup below.

## Quick start

Install **uv**, **Node.js 24 with npm**, and **Make**. Setup selects Python 3.12. Cloning this private repository requires GitHub access.

```sh
git clone https://github.com/AmjadAzward/model-forge.git
cd model-forge
make setup
make dev
```

Open [ModelForge on localhost](http://localhost:3000). The [interactive API docs](http://127.0.0.1:8000/docs) and [health check](http://127.0.0.1:8000/api/v1/health) are available once the backend starts.

> [!IMPORTANT]
> The default workspace is for one trusted user. Anyone who can reach an unprotected API can read or delete projects. Keep it on loopback and review [security and data retention](SECURITY.md) before sharing access.

## Train your first model

1. On **Dashboard**, choose **Try synthetic data**. ModelForge generates 300 rows with five features and a binary target named `label`.
2. In **Datasets**, inspect the histogram and quality warnings. Choose **Configure AutoML** and keep `label` as the target.
3. Click **Start training**. In **Jobs**, wait for the run to finish and choose **View results**.
4. Compare the validation scores in **Experiments**. Check the separate held-out metrics, then select **Register model** and give it a name.
5. In **Models**, choose **Deploy**. In **Deployments**, click **Load example** and **Predict**. Check **Monitoring** for the request and its latency.

Prefer the terminal? With the API running, use `make train-demo` in another shell to create a fresh project, train candidates and print the winning experiment.

## Workspace gallery

Select any screenshot to open it at full size.

| **Dataset profile** | **Visual pipeline** |
| --- | --- |
| [![Feature histogram and per-column statistics](docs/assets/profile.png)](docs/assets/profile.png) | [![Connected Dataset, Preprocess, AutoML and Evaluate stages](docs/assets/pipeline.png)](docs/assets/pipeline.png) |
| Inspect missing values, distributions and possible leakage before choosing inputs. | Configure preprocessing and save a four-stage workflow for another run. |
| **Experiment results** | **Prediction endpoint** |
| [![Validation scores and separate test metrics](docs/assets/evaluation.png)](docs/assets/evaluation.png) | [![JSON input and response showing the predicted class and probabilities](docs/assets/prediction.png)](docs/assets/prediction.png) |
| Compare trial scores, inspect the confusion matrix and review permutation importance. | Edit the example JSON, submit a batch or roll back to the previous model version. |

## Explore a result

The gallery shows a real run on the synthetic sample with seed 42. ModelForge reserved 60 rows for testing and used three-fold cross-validation on the other 240. Each fold fitted its own preprocessing pipeline.

| Candidate | Mean validation accuracy |
| --- | ---: |
| **Random forest** | **93.75%** |
| Decision tree | 92.50% |
| Logistic regression | 91.25% |
| Dummy baseline | 50.42% |

The random forest ranked first. After refitting on the 240 training rows, it classified **59 of 60 held-out rows** correctly. Its weighted F1 was **0.98333** and ROC AUC was **0.96778**. These measurements describe this sample only. For your own data, choose a split that reflects how new observations arrive.

<details>
<summary><strong>Which task and model should I try?</strong></summary>

| Task | Starting point |
| --- | --- |
| Classification | Compare logistic regression and a random forest against the dummy baseline. |
| Regression | Compare Ridge and tree ensembles using a numeric target. |
| Text classification | Select a text column to fit TF-IDF inside the pipeline. |
| Clustering | Start with K-Means. DBSCAN and agglomerative clustering support fitting only. |
| Anomaly detection | Try Isolation Forest, Local Outlier Factor or One-Class SVM. |
| Forecasting | Compare naive, seasonal, moving-average and lagged Ridge forecasts on a regular series. |
| Neural networks | Install the optional PyTorch dependencies for a tabular MLP or a small grayscale CNN. |

The [estimator registry](backend/app/algorithms.py) contains 34 scikit-learn entries. See the [workflow guide](docs/workflows.md) for split strategies, supported transformations, image formats and forecasting limits.

</details>

## Make a prediction with Python

Run this with `.venv/bin/python` from the repository root while the API is running. The example creates its own project, trains a classifier and deploys it locally.

```python
from modelforge import Client

client = Client()
run = client.seed(train=True)
model = client.request("models/register", {
    "experiment": run["id"],
    "name": "sample-classifier",
})
endpoint = client.request("deployments", {"model": model["id"]})
rows = [{"a": 0, "b": 1, "c": 0, "d": 1, "e": 0}]
print(client.predict(endpoint["id"], rows))
```

The [API guide](docs/api.md) covers uploading your own data, checking jobs, calling endpoints with cURL and exporting models.

## Architecture

```mermaid
flowchart LR
  UI[Next.js workspace] --> API[FastAPI]
  SDK[Python SDK and CLI] --> API
  API --> DB[(SQLite or PostgreSQL)]
  API --> Q[Local executor or Redis and Celery]
  Q --> W[CPU training worker]
  W --> DB
  W --> F[(Parquet and model files)]
  F --> API
  API --> P[Prediction and monitoring]
```

| Layer | Implementation |
| --- | --- |
| [Web workspace](frontend/app) | Next.js App Router, React, TypeScript, React Flow and Recharts |
| [API and storage](backend/app) | FastAPI, SQLAlchemy, SQLite or PostgreSQL, pandas and PyArrow |
| [Training](backend/app/training.py) | scikit-learn pipelines, Optuna trials and optional CPU PyTorch |
| [Serving](backend/app/serving.py) | Versioned models, integrity checks, batch predictions and rollback |
| [Automation](sdk/modelforge) | Python client, CLI and [GitHub Actions](.github/workflows/ci.yml) |

## Setup options and testing

| Command | Purpose |
| --- | --- |
| `make setup` | Install the lightweight Python and frontend dependencies from lockfiles. |
| `make deep` | Add PyTorch and Pillow before starting the API. |
| `make dev` | Start the local web app and API. |
| `make seed` / `make train-demo` | Create a synthetic dataset or run the full training example against the running API. |
| `make test` | Run Python linting, formatting checks, tests and TypeScript checks. |
| `make build` | Build the production frontend. |
| `make browser` | Test the running app with Chromium. See [test setup](CONTRIBUTING.md). |

<details>
<summary><strong>Run the Docker Compose stack</strong></summary>

Copy `.env.example` to `.env` and set a unique alphanumeric `POSTGRES_PASSWORD`. Keep this file private.

```sh
make docker-up
docker compose logs -f api worker
```

Once the API and worker are ready, run `docker compose exec api modelforge train-demo` in another terminal. Use `make docker-down` to stop the services. Named volumes retain the database and model files. This profile uses PostgreSQL, Redis and Celery and excludes PyTorch.

</details>

## Documentation and roadmap

- [Workflow guide](docs/workflows.md) covers supported input formats, preprocessing, model evaluation and drift checks.
- [Deployment guide](docs/deployment.md) covers manual installation, environment variables and troubleshooting.
- [Implementation status](STATUS.md) tracks verified features and remaining work, including Python service user accounts, general-purpose SHAP, LIME, MLflow, ONNX and GPU training.
- [Contributing](CONTRIBUTING.md) explains how to run checks and submit changes.

## License

ModelForge is released under the [MIT License](LICENSE). See [dependency versions and licenses](docs/dependencies.md) for third-party notices and sample data provenance.
