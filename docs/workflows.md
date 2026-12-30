# Workflow guide

## Data and feature preparation

Create a project or choose **Try synthetic data**. Drag CSV, TSV, JSON records, JSON Lines, XLSX or Parquet files into Datasets. Keep tables under 8 MiB, 50,000 rows, 100 columns and one million cells. Each upload creates a version under its filename. Duplicate detection compares normalized Parquet bytes. Check types, missing rates, quartiles, histograms and correlation warnings. Unique continuous features can trigger false identifier warnings. Inspect suspicious features before excluding them.

AutoML accepts mean, median and most frequent numeric imputation, standard, robust and min-max scaling, one-hot or ordinal category encoding, PCA, variance filtering and polynomial expansion. Select one text column for a 256-term TF-IDF representation. Exclude IDs, post-outcome fields, and sensitive columns as appropriate. The feature preview fits a disposable transform on up to 200 rows. Training creates new transformers inside each fold. Unknown categories map to all zeros or ordinal −1. Avoid identifier leakage and repeated customers across folds by selecting a group.

## Training

1. Choose a target and task. Leave the algorithm list empty for registry defaults. For clustering and anomaly detection select one algorithm and exclude any ground-truth labels.
2. For supervised search the first trials visit candidates in order. Set enough trials to cover the list. Additional Optuna trials can revisit estimators and vary supported parameters. Small budgets can stop before all candidates run. Higher scores win, including negative errors. A score of −2 is better than −5.
3. The supervised holdout is 20%. Classification uses stratification by default. Grouped splits hold out entire groups. Chronological mode expects sorted rows and uses forward splits. Use only one split strategy at a time.
4. In Pipelines drag stages to move them and reconnect removed edges in the prescribed order. Choose the dataset and transformation settings, save the graph and click **Run saved**. Saving again creates another copy. Start training uses the current settings directly.
5. Jobs shows progress, failures, retry and cancellation. Experiments ranks completed validation trials. Only the selected estimator is refit on the training partition and scored on the holdout. Repeated manual choices based on test scores can bias results. Clustering metrics describe the fitted sample. Anomaly counts give no indication of precision.
6. Permutation importance uses three repetitions and up to 500 held-out rows with the estimator's default score. Correlated inputs can mask each other. Compare groups reports classification accuracy or regression MAE with sample counts. Differences can be noisy, especially for small groups.

## Advanced tasks

**Forecasting** expects a regular date column and a numeric target. The final horizon is held out. Naive, seasonal, trailing mean and recursive Ridge forecasts are compared by MAE and RMSE. Future forecasts refit on the full observed series. This endpoint runs separately from the registry.

**Neural** uses the optional deep dependencies. The MLP has one configurable hidden layer. The CNN accepts a ZIP containing class/image.png or class/image.jpg files, up to 1,000 images, 2–50 classes, 2,048 pixels per side and 32 MiB uncompressed. Images become 16 × 16 grayscale. Only use independent examples. Data splits reserve 20% for testing and 20% of the rest for validation. The lowest validation loss determines which weights are exported. No pretrained data is downloaded.

## Serving and monitoring

Use **Register model** in Experiments. Reuse a name for a new version. Deploy a version from Models or replace an existing endpoint of the same name. Rollback swaps the current and previous versions. Approval is an informational label. Estimators without predict cannot be served.

Load an example, edit the rows array and choose Predict. The schema example contains the first feature row from training data. Keep JSON types consistent. Single and batch routes accept 1–1,000 rows. For a CNN, send a multipart image file under the file field to the endpoint suffix /predict/image.

Monitoring shows request latency and error counts. Select a reference in Datasets and compare another version in Monitoring. Numeric features use two-sample KS and Wasserstein distance. Categorical features use Jensen-Shannon distance. Missing observations are dropped per feature. No automatic multiple-testing correction or ground-truth performance assessment is applied.
