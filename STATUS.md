# Implementation status

The local Python workspace is a single-user CPU application. The separate hosted workspace uses owner-issued member keys. [info.md](info.md) describes the broader target. This release covers part of that specification. It is intended for local experimentation on trusted data.

## Verification on 30 December 2026

- Apple silicon Mac, 8 GiB RAM, 8 logical CPUs, Python 3.12, Node 25.9.0. CPU training verified. PyTorch detected MPS and no CUDA. Neither accelerator was used.
- Lightweight isolated environment ran 45 tests successfully. The 2 optional neural checks skipped without PyTorch. With the deep and server extras installed all 47 passed. Ruff lint, Ruff formatting and strict TypeScript passed.
- Warnings include a TestClient deprecation, a NumPy deprecation in scikit-learn gradient boosting and incomplete convergence on the small scikit-learn MLP test. The latter tests serialization consistency. It establishes no quality threshold.
- Next.js production build succeeded. One Chromium workflow passed through creating a project, CSV upload, profiling, synthetic sample creation, pipeline execution, registration, deployment, example prediction and monitoring.
- FastAPI integration tests exercised training and trial persistence, model versions, rollback, cancellation, malformed input rejection, API key checks, permutation importance and identical-dataset drift. A standalone API run additionally exercised XLSX, Parquet, JSON, CSV, a categorical group audit, forecasting, TF-IDF prediction and image ZIP training followed by a single-image prediction.
- The registry test fits all 34 scikit-learn entries on deterministic numeric data. Predictions match the reloaded artifacts for 32 estimators. Agglomerative clustering and DBSCAN are fit-only. Birch is stored as its nearest-subcluster prediction rule. Other datasets, solver choices and environments may require separate compatibility checks.
- The leakage test checks chronological fold boundaries, training-only imputer medians and an unseen category. Supervised search uses an outer holdout and fits the entire pipeline within cross-validation. Group and temporal correctness still depend on the selected inputs.
- [Measured example and screenshot](README.md) · [dependency versions](docs/dependencies.md) · [startup and hosting](docs/deployment.md) · [SDK examples](docs/api.md).

## Phase coverage

| Area | Working scope | Remaining work |
| --- | --- | --- |
| Foundation | Local projects, search, rename, archive, settings copy, SQLite, activity through job records | Python service multi-user authorization, normalized schema, incremental migrations, project config export |
| Data | Six tabular formats, normalized file versions, paged preview, distribution plots, correlation data, warnings and report download | Advanced plots, larger-than-memory streaming, database and cloud imports |
| Features | Imputation, scaling, encoding, variance filter, quadratic features, PCA, class weighting, TF-IDF | Custom feature expressions, resampling, extensive outlier controls and lineage |
| Training | Classification, regression, clustering, anomaly detection, seeded TPE and random search, time and RSS checks, retry and cancellation | Grid search, pruning, custom search spaces, external boosting libraries and hard sandboxing |
| Pipelines | Editable React Flow positions and connections, save, reload and execute a validated four-stage chain | Branching graphs, arbitrary node types, node-level execution telemetry and visual import/export |
| Explainability | Permutation importance, held-out group comparisons and exact two-feature SHAP in the browser lab | General-purpose SHAP, LIME, PDP and extended fairness diagnostics |
| Registry | Automatic experiment records, manual model registration, versioning, endpoint replacement and rollback, skops and neural exports | MLflow integration, ONNX, S3, model caching and enforcement of approval gates |
| Monitoring | Successful and failed inference events, mean latency, numeric and categorical drift against uploaded versions | Prediction-distribution history, alerts, delayed ground truth and retraining workflow |
| Developer tools | OpenAPI playground, CLI, SDK, docs, Make targets, CI configuration | Dedicated code editor, rich request generator, full route and design-system coverage |
| Hosting | Local CPU mode, Docker and optional server dependencies | Public hosting, hardened demo service, user isolation and GPU profile |

## Advanced modules

| Module | Verification | Limit |
| --- | --- | --- |
| PyTorch MLP | CPU classification, checkpoint restore and API prediction tested | Regression path implemented but unverified. One configurable hidden layer |
| Computer vision | CPU CNN, archive traversal rejection, ZIP ingestion, checkpoint and image prediction tested | Small grayscale inputs. No pretrained networks, Grad-CAM or image gallery |
| NLP | TF-IDF and logistic regression tested through inference | No transformer training or dedicated vocabulary explorer |
| Forecasting | Regular series backtest and forecast API tested | Four methods, one holdout window. No ARIMA, exogenous features or forecast deployment |
| Anomaly detection | Isolation Forest, LOF and One-Class SVM fit and reload tested | No labeled anomaly evaluation or statistical detector |
| GPU | Capability detection only | GPU training unavailable |

## Operational limits

Use one API process for local mode. Metadata and dashboard queries currently load complete collections. Ingestion and inference limits are best effort. Only the local worker marks interrupted jobs failed on restart. Failure recovery across distributed workers, sustained load, browser coverage of every control, internationalization, accessibility and security hardening remain unverified. See [security and data retention](SECURITY.md).

## Container verification

[GitHub Actions run 52670373269](https://github.com/AmjadAzward/model-forge/actions/runs/52670373269) passed both Linux jobs at code revision 4c5ff1b. The Compose check built the images, started PostgreSQL, Redis, Celery, FastAPI and Next.js, checked API health, ran a real training demo through the queue and fetched the web page. The separate lightweight job ran setup, tests, production build and the Chromium workflow. Docker was unavailable locally on macOS. GitHub reported an action runtime deprecation warning and ran the affected actions on Node 24.


## Hosted lab verification

Production browser checks at 390 and 1280 pixels covered the landing page, drawing, undo, model arena, neural and surface controls, local CSV recommendations, SHAP score reconstruction and single-page PDF parsing. An integration check created a temporary member, verified owner/member library separation, published and removed a synthetic evaluation page, deleted its model and verified revoked access. No OAuth provider, hosted Python training cluster or external AI service is required for these features.
