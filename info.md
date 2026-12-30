# MODELFORGE — End-to-End Automated Machine Learning & MLOps Platform

**Tagline: From raw data to intelligent models.**

## 1. Your role

Act as a senior machine learning engineer, AI researcher, data scientist, MLOps engineer, software architect, full-stack developer, UI/UX designer and DevOps engineer.

Build a complete, functional, open-source application named ModelForge.

ModelForge is an end-to-end automated machine learning platform that enables users to transform raw datasets into trained, evaluated, explainable and deployable machine learning models through a professional visual interface.

The platform should provide selected capabilities inspired by:

- Google Vertex AI
- Azure Machine Learning
- DataRobot
- H2O AutoML
- MLflow
- Weights & Biases
- Hugging Face

Do not copy their branding, proprietary interfaces or source code.

Build an independent, original application.

Create the entire project inside a single Git repository.

Do not stop at planning, scaffolding, placeholder interfaces or mock implementations.

Implement, integrate, test and document the complete application.

## 2. Project objectives

Create a platform supporting the complete machine learning lifecycle:

- Dataset ingestion
- Exploratory data analysis
- Data quality assessment
- Automated preprocessing
- Feature engineering
- Feature selection
- Machine learning training
- Deep learning training
- Automated machine learning
- Hyperparameter optimization
- Experiment tracking
- Model evaluation
- Explainable AI
- Responsible AI
- Model versioning
- Model registry
- Prediction generation
- Model deployment
- Model monitoring
- Data drift detection
- Model export
- Reproducible ML workflows

All model training, predictions, metrics and visualizations must originate from real computations.

Do not fabricate accuracy scores, training results, model performance or analytics.

## 3. Technology stack

### Frontend

- Next.js with App Router
- TypeScript
- React
- Tailwind CSS
- shadcn/ui
- Lucide React
- Recharts
- Plotly.js
- React Flow
- TanStack Query
- Zustand
- Monaco Editor
- Framer Motion for restrained animations

### Backend

- Python
- FastAPI
- Uvicorn
- Pydantic
- SQLAlchemy
- Alembic
- WebSockets or Server-Sent Events
- Pytest

### Machine learning

- Scikit-learn
- XGBoost
- LightGBM
- CatBoost
- NumPy
- SciPy

### Deep learning

- PyTorch
- Torchvision where required

### Data processing

- Pandas
- Polars
- Apache Arrow
- DuckDB

### Automated machine learning

- Optuna
- Scikit-learn pipelines
- Cross-validation
- Automated model selection
- Automated feature preprocessing

### Explainable and responsible AI

- SHAP
- LIME
- Fairlearn
- Permutation importance
- Partial dependence plots

### MLOps

- MLflow
- ONNX
- ONNX Runtime
- Evidently or equivalent supported drift detection methods
- Model artifact management
- Experiment tracking

### Infrastructure

- PostgreSQL
- SQLite fallback
- Redis
- Celery
- Docker
- Docker Compose
- GitHub Actions
- Local filesystem artifact storage
- Optional S3-compatible artifact storage

Select stable, mutually compatible dependency versions.

Pin dependencies and create appropriate lockfiles.

Do not require every optional dependency for the lightweight installation.

## 4. Hardware compatibility

The development environment may be an older Intel-based MacBook Air with limited memory and no dedicated GPU.

Design ModelForge to support:

- CPU-only execution
- Lightweight local training
- Optional GPU acceleration
- Remote training environments
- Configurable memory limits
- Configurable training time limits
- Configurable worker concurrency
- Small demonstration datasets

Detect available hardware capabilities.

Display:

- CPU information
- Available memory
- Operating system
- GPU availability
- CUDA availability where applicable
- PyTorch device availability
- Active training device

Use CPU as the default training device.

Enable GPU training only when supported and verified.

Do not require CUDA for the application to function.

Provide three installation profiles:

1. Lightweight CPU development
2. Full machine learning and MLOps installation
3. Optional GPU-enabled training installation

Avoid installing unnecessary heavyweight dependencies in the lightweight profile.

## 5. System architecture

Implement a modular architecture:

```text
ModelForge Web Application
            |
            v
       FastAPI API
            |
    +-------+--------+
    |                |
    v                v
Metadata Store    Job Manager
                     |
                     v
               Training Workers
                     |
       +-------------+-------------+
       |             |             |
       v             v             v
 Preprocessing    AutoML       Deep Learning
       |             |             |
       +-------------+-------------+
                     |
                     v
              Model Evaluation
                     |
                     v
             Experiment Tracking
                     |
                     v
                Model Registry
                     |
                     v
              Prediction Service
                     |
                     v
              Model Monitoring
```

Separate:

- Dataset management
- Data preprocessing
- Feature engineering
- Training orchestration
- Algorithm implementations
- Experiment tracking
- Model evaluation
- Model artifacts
- Deployment management
- Prediction serving
- Monitoring

Long-running training jobs must not block API request handling.

Use a background worker system.

Provide a lightweight local worker mode that does not require Redis for initial development.

Use Redis and Celery for the full deployment.

Persist job status and recover interrupted jobs appropriately.

## 6. Project workspace management

Allow users to organize machine learning work into projects.

Each project should contain:

- Unique ID
- Project name
- Description
- Machine learning task type
- Associated datasets
- Experiments
- Training pipelines
- Trained models
- Deployment configurations
- Monitoring reports
- Creation date
- Last modified date

Features:

- Create project
- Edit project
- Duplicate project configuration
- Archive project
- Delete project
- Search projects
- Filter projects
- View project activity
- Export project configuration

Provide a single-user local workspace by default.

For hosted multi-user deployments, implement authenticated access and project ownership checks.

## 7. Dataset management

Support dataset ingestion from:

- CSV
- TSV
- Excel
- JSON
- JSON Lines
- Parquet

Optional integrations:

- Hugging Face datasets
- Public dataset URLs with secure validation
- PostgreSQL
- SQLite
- DuckDB
- S3-compatible storage

Implement:

- Drag-and-drop uploads
- Multiple dataset uploads
- Upload progress
- Dataset preview
- Automatic schema detection
- Column type inference
- Dataset versioning
- Duplicate detection
- Dataset hashing
- Dataset metadata
- Dataset descriptions
- Dataset search
- Dataset deletion
- Dataset export

Each dataset should display:

- Number of rows
- Number of columns
- File size
- Column names
- Data types
- Missing values
- Duplicate rows
- Unique values
- Numerical distributions
- Categorical distributions
- Memory usage estimates

Use pagination for large datasets.

Avoid loading entire large datasets into frontend memory.

Use Polars, Arrow or DuckDB for suitable large-data operations.

Apply upload size and processing limits.

## 8. Exploratory data analysis

Create a complete interactive EDA workspace.

Automatically calculate:

- Mean
- Median
- Mode
- Standard deviation
- Variance
- Minimum
- Maximum
- Quartiles
- Interquartile range
- Skewness
- Kurtosis
- Missing-value percentages
- Unique-value counts
- Duplicate percentages

Visualizations:

- Histograms
- Box plots
- Violin plots
- Scatter plots
- Correlation heatmaps
- Bar charts
- Density plots
- Missing-value heatmaps
- Class distribution charts
- Pairwise feature relationships
- Time-series plots

Allow users to select columns and customize visualizations.

Provide data quality warnings for:

- High missing-value percentages
- Constant columns
- Highly correlated features
- Duplicate records
- Potential outliers
- Class imbalance
- Inconsistent data types
- Potential identifier columns
- Potential target leakage

Treat automated leakage warnings as heuristics rather than guaranteed findings.

Generate downloadable data profiling reports.

## 9. Data preprocessing engine

Implement configurable preprocessing pipelines.

### Missing values

Support:

- Mean imputation
- Median imputation
- Most frequent imputation
- Constant-value imputation
- KNN imputation
- Row removal
- Column removal

### Numerical transformations

Support:

- Standard scaling
- Min-max scaling
- Robust scaling
- Normalization
- Log transformation
- Power transformation
- Quantile transformation

### Categorical encoding

Support:

- One-hot encoding
- Ordinal encoding
- Frequency encoding
- Target encoding with leakage-safe fitting

Handle unseen categories during prediction.

### Outlier handling

Support:

- IQR-based detection
- Z-score detection
- Isolation Forest detection
- Winsorization
- Clipping
- Optional outlier removal

### Class imbalance

Support:

- Class weighting
- Random oversampling
- Random undersampling
- SMOTE where appropriate

Apply resampling only within training folds.

Never apply resampling to validation or test datasets.

### Data splitting

Support:

- Training and testing split
- Training, validation and testing split
- Stratified splitting
- Group-aware splitting
- Time-based splitting
- K-fold cross-validation
- Stratified K-fold
- Time-series cross-validation

Fit all learned preprocessing operations only on training data or training folds.

Prevent data leakage.

Save preprocessing transformations as part of the trained model pipeline.

## 10. Feature engineering

Implement a dedicated feature engineering workspace.

Support:

- Feature creation
- Mathematical transformations
- Feature interactions
- Polynomial features
- Numerical binning
- Date and time extraction
- Rolling statistics
- Lag features
- Text length features
- TF-IDF features
- Principal Component Analysis
- Variance threshold selection
- Mutual information
- SelectKBest
- Recursive feature elimination
- Model-based feature selection

Provide feature importance previews.

Allow users to compare original and transformed datasets.

Preserve feature lineage.

Use a safe declarative expression format for custom feature transformations.

Do not execute arbitrary user-provided Python code on the server.

## 11. Supported machine learning tasks

Implement the following task categories.

### Binary classification

Examples:

- Customer churn
- Spam classification
- Fraud classification
- Customer conversion

### Multiclass classification

Examples:

- Product categorization
- Iris species classification
- Handwritten digit classification

### Regression

Examples:

- House price prediction
- Demand estimation
- Revenue prediction

### Clustering

Examples:

- Customer segmentation
- Behavioral grouping
- Dataset exploration

### Anomaly detection

Examples:

- Unusual transactions
- Equipment anomalies
- Operational irregularities

### Time-series forecasting

Examples:

- Sales forecasting
- Demand forecasting
- Energy consumption forecasting

### Natural language processing

Examples:

- Sentiment classification
- Text categorization
- Spam detection

### Computer vision

Examples:

- Image classification
- Handwritten digit recognition
- Basic transfer learning

Prioritize tabular classification, regression and clustering before implementing advanced task categories.

Do not represent every algorithm as compatible with every task.

## 12. Machine learning algorithm library

Implement an extensible algorithm registry.

### Classification algorithms

- Logistic Regression
- Decision Tree
- Random Forest
- Extra Trees
- Gradient Boosting
- HistGradientBoosting
- AdaBoost
- Support Vector Machine
- K-Nearest Neighbors
- Naive Bayes
- XGBoost
- LightGBM
- CatBoost
- Multilayer Perceptron

### Regression algorithms

- Linear Regression
- Ridge Regression
- Lasso Regression
- Elastic Net
- Decision Tree Regressor
- Random Forest Regressor
- Extra Trees Regressor
- Gradient Boosting Regressor
- HistGradientBoosting Regressor
- Support Vector Regression
- K-Nearest Neighbors Regressor
- XGBoost Regressor
- LightGBM Regressor
- CatBoost Regressor

### Clustering algorithms

- K-Means
- MiniBatch K-Means
- DBSCAN
- Agglomerative Clustering
- Gaussian Mixture Models
- Birch

### Anomaly detection algorithms

- Isolation Forest
- Local Outlier Factor
- One-Class SVM
- Statistical anomaly detection

Only expose prediction capabilities supported by the selected estimator.

### Time-series forecasting algorithms

- Naive forecast
- Seasonal naive forecast
- Moving average
- Exponential smoothing
- ARIMA or SARIMA through compatible libraries
- Lag-feature regression models
- Optional LSTM forecasting

Provide baseline models for every supported supervised task.

Each algorithm must expose:

- Name
- Description
- Supported task types
- Hyperparameters
- Default configuration
- Resource requirements
- Estimated complexity
- Supported evaluation metrics
- Export compatibility

Handle optional dependencies gracefully.

## 13. Automated machine learning engine

Build a genuine AutoML engine.

Workflow:

```text
Select Dataset
      |
      v
Select Target and Task Type
      |
      v
Validate Dataset
      |
      v
Create Leakage-Safe Data Splits
      |
      v
Build Preprocessing Pipelines
      |
      v
Train Candidate Models
      |
      v
Cross-Validation
      |
      v
Hyperparameter Optimization
      |
      v
Rank Candidate Models
      |
      v
Evaluate Selected Model on Held-Out Test Data
      |
      v
Register Best Model
```

Allow users to configure:

- Prediction target
- Task type
- Evaluation metric
- Candidate algorithms
- Training time budget
- Maximum trials
- Cross-validation folds
- Random seed
- CPU usage
- Memory limits
- Feature exclusions
- Class imbalance handling

Provide training modes:

### Quick training

- Lightweight algorithms
- Small search space
- Limited cross-validation
- Short execution budget

### Balanced training

- Multiple candidate models
- Cross-validation
- Moderate hyperparameter tuning

### Advanced training

- Expanded algorithm selection
- Larger search spaces
- More trials
- Optional GPU-supported models

### Custom training

- User-selected algorithms
- Custom hyperparameters
- Custom preprocessing
- Custom evaluation metrics

Use validation or cross-validation results for model selection.

Keep the final test dataset separate from hyperparameter tuning and model selection.

Display the model leaderboard using validation results.

Report final held-out test performance separately.

Do not repeatedly use the test set to optimize the model.

## 14. Hyperparameter optimization

Integrate Optuna.

Support:

- Random search
- Grid search
- Tree-structured Parzen Estimator
- Bayesian-style optimization through supported Optuna samplers
- Trial pruning where appropriate

Allow users to configure:

- Number of trials
- Optimization metric
- Search space
- Timeout
- Random seed
- Parallel trial count
- Early stopping
- Pruning strategy

Visualizations:

- Optimization history
- Parameter importance
- Trial comparison
- Parallel coordinate plots
- Hyperparameter distributions
- Best trial progression

Persist trial results.

Handle failed and cancelled trials correctly.

Do not report pruned or failed trials as successful.

## 15. Visual machine learning pipeline builder

Build an interactive node-based pipeline editor using React Flow.

Supported node categories:

### Data sources

- Dataset
- Database source
- Sample dataset

### Preprocessing

- Missing-value imputation
- Scaling
- Encoding
- Outlier handling
- Data splitting

### Feature engineering

- Feature selection
- PCA
- Feature creation
- Text vectorization

### Training

- Classification model
- Regression model
- Clustering model
- Neural network
- AutoML

### Evaluation

- Cross-validation
- Classification metrics
- Regression metrics
- Clustering metrics

### Deployment

- Model registry
- Prediction endpoint
- Model export

Features:

- Drag-and-drop nodes
- Connect nodes
- Node configuration
- Connection validation
- Pipeline validation
- Save pipeline
- Duplicate pipeline
- Import pipeline
- Export pipeline
- Execute pipeline
- Execution progress
- Node execution status
- Error highlighting
- Pipeline templates

Represent pipelines as validated directed acyclic graphs.

Prevent circular dependencies.

Use a declarative JSON configuration.

Execute real backend operations for every supported node.

Do not create a purely decorative pipeline editor.

## 16. Deep learning studio

Create a dedicated neural network training workspace using PyTorch.

Initially support:

- Multilayer perceptrons
- Tabular classification
- Tabular regression
- Basic convolutional neural networks
- Image classification

Optional advanced architectures:

- Recurrent neural networks
- LSTM
- GRU
- Transfer learning

Allow users to configure:

- Input dimensions
- Hidden layers
- Neurons per layer
- Activation functions
- Dropout
- Batch normalization
- Optimizer
- Learning rate
- Batch size
- Number of epochs
- Loss function
- Weight decay
- Early stopping
- Learning rate scheduling

Supported optimizers:

- SGD
- Adam
- AdamW
- RMSprop

Supported activation functions:

- ReLU
- Leaky ReLU
- Sigmoid
- Tanh
- GELU

Validate network architecture compatibility.

Display:

- Neural network architecture
- Layer dimensions
- Parameter counts
- Trainable parameters
- Training loss
- Validation loss
- Training metrics
- Validation metrics
- Epoch progression
- Learning rate
- Training duration

Implement checkpointing.

Allow cancellation of running training jobs.

Restore the best validation checkpoint where configured.

Use lightweight models for CPU development.

Do not automatically download large pretrained models without informing the user.

## 17. Computer vision module

Implement image classification using PyTorch.

Support:

- Image dataset uploads
- Class-based folder structures
- Validated ZIP dataset imports
- Image previews
- Class distribution
- Image resizing
- Image normalization
- Data augmentation
- Training and validation splits

Supported augmentations:

- Horizontal flipping
- Rotation
- Cropping
- Brightness adjustment
- Contrast adjustment

Apply augmentation only to training data.

Provide:

- Basic CNN
- Optional MobileNet transfer learning
- Optional ResNet transfer learning

Features:

- Training progress
- Confusion matrix
- Per-class metrics
- Misclassified image inspection
- Single-image prediction
- Batch-image prediction
- Grad-CAM visualization for compatible architectures

Prevent unsafe ZIP extraction and decompression bombs.

Limit image dimensions and dataset sizes.

Clearly identify pretrained models and their licenses.

## 18. Natural language processing module

Implement lightweight text classification.

Support:

- Sentiment classification
- Spam classification
- Topic classification
- Custom text classification

Implement:

- Text cleaning
- Tokenization
- Stop-word handling
- Bag-of-words
- TF-IDF
- Logistic Regression
- Naive Bayes
- Linear SVM

Optional:

- Small pretrained transformer fine-tuning on compatible hardware

Do not require paid LLM APIs.

Provide:

- Text dataset preview
- Class distribution
- Vocabulary statistics
- Training metrics
- Confusion matrix
- Text prediction playground
- Prediction probabilities where supported
- Feature importance or explanation where supported

Keep transformer-based training optional.

## 19. Time-series forecasting studio

Implement a dedicated forecasting workflow.

Allow users to select:

- Timestamp column
- Target column
- Forecast horizon
- Sampling frequency
- Seasonal period
- Exogenous features

Implement:

- Timestamp validation
- Chronological sorting
- Missing timestamp detection
- Frequency inference
- Lag features
- Rolling statistics
- Seasonal features
- Trend visualization
- Seasonal decomposition where appropriate

Provide:

- Historical observations
- Forecast visualization
- Actual versus predicted values
- Forecast error metrics
- Residual analysis
- Backtesting
- Rolling-origin evaluation

Use chronological train-validation-test splitting.

Never randomly shuffle time-series data for forecasting evaluation.

Display prediction intervals only when the underlying method supports them.

## 20. Training job management

Create a dedicated training job system.

Job statuses:

- Queued
- Preparing
- Running
- Completed
- Failed
- Cancelling
- Cancelled
- Interrupted

Display:

- Job ID
- Project
- Dataset
- Algorithm
- Current stage
- Progress
- Start time
- Elapsed time
- Training logs
- Worker status
- Resource usage where measurable
- Error messages

Allow users to:

- Start training
- Cancel training
- Retry failed training
- Duplicate training configuration
- Inspect logs
- View completed results

Do not display invented progress percentages when actual progress cannot be measured.

Use stage-based progress indicators when necessary.

Ensure training cancellation is cooperative or safely isolated.

Clean up temporary resources after cancellation.

## 21. Experiment tracking

Integrate MLflow or a compatible experiment tracking abstraction.

Track:

- Experiment ID
- Run ID
- Dataset version
- Model algorithm
- Hyperparameters
- Preprocessing configuration
- Feature configuration
- Random seed
- Training device
- Dependency versions
- Git commit where available
- Training duration
- Validation metrics
- Test metrics
- Model artifacts
- Evaluation plots
- Training logs

Allow users to:

- Create experiments
- Compare experiments
- Filter runs
- Sort runs
- Search runs
- Add tags
- Add notes
- Reproduce training configurations
- Download artifacts
- Register trained models

Use consistent run identifiers between the application database and tracking system.

Avoid duplicating large artifacts unnecessarily.

## 22. Model evaluation

Create a comprehensive evaluation workspace.

### Classification metrics

- Accuracy
- Balanced accuracy
- Precision
- Recall
- F1-score
- Macro F1
- Weighted F1
- ROC-AUC where applicable
- PR-AUC where applicable
- Log loss
- Matthews correlation coefficient

Visualizations:

- Confusion matrix
- ROC curve
- Precision-recall curve
- Calibration curve
- Class-wise performance
- Prediction probability distribution
- Threshold analysis

### Regression metrics

- Mean absolute error
- Mean squared error
- Root mean squared error
- R-squared
- Median absolute error
- Mean absolute percentage error where appropriate

Visualizations:

- Actual versus predicted
- Residual distribution
- Residual versus predicted
- Error histogram
- Prediction error plots

### Clustering metrics

- Silhouette score
- Davies-Bouldin index
- Calinski-Harabasz score
- Cluster sizes
- Cluster visualization

### Forecasting metrics

- MAE
- RMSE
- MASE where valid
- MAPE where valid
- SMAPE

Calculate metrics only when mathematically applicable.

Handle undefined metrics safely.

Document metric interpretation.

Distinguish validation metrics from final test metrics.

## 23. Model leaderboard

Create a model comparison leaderboard.

Display:

- Model rank
- Algorithm
- Primary validation metric
- Secondary metrics
- Training duration
- Inference latency
- Model size
- Hyperparameter configuration
- Experiment ID
- Model status

Features:

- Sort by metric
- Filter by algorithm
- Compare selected models
- View training configuration
- View evaluation report
- Register model
- Export leaderboard

Support selecting a model based on:

- Best predictive performance
- Lowest inference latency
- Smallest model size
- Balanced performance

Do not combine incomparable metrics into an unexplained universal score.

## 24. Explainable AI studio

Implement real model explainability.

Support:

- SHAP
- LIME
- Permutation importance
- Native model feature importance
- Partial dependence plots
- Individual conditional expectation plots

Provide global explanations:

- Feature importance
- SHAP summary plots
- Feature contribution distributions
- Feature dependence plots

Provide local explanations:

- Individual prediction explanations
- Feature contributions
- SHAP waterfall plots
- LIME explanations
- Prediction confidence where supported

Use appropriate explainers for each model type.

Limit expensive explanation workloads.

Clearly explain that feature importance and SHAP values do not establish causation.

Do not fabricate explanation values.

## 25. Responsible AI and fairness

Implement a responsible AI workspace.

Allow users to select relevant group attributes when appropriate.

Calculate supported fairness metrics:

- Demographic parity difference
- Demographic parity ratio
- Equal opportunity difference
- Equalized odds difference
- Group-specific accuracy
- Group-specific false positive rates
- Group-specific false negative rates

Provide:

- Group performance comparisons
- Sample size warnings
- Fairness metric explanations
- Model limitation documentation
- Dataset quality warnings
- Model cards

Do not infer sensitive personal attributes from unrelated data.

Do not declare a model fair or unbiased based on a single metric.

Explain that fairness metrics may conflict and require contextual interpretation.

Avoid using the application as an automated high-stakes decision system.

Include appropriate limitations for medical, financial, employment and legal applications.

## 26. Model registry

Create a centralized model registry.

Each model should contain:

- Model ID
- Model name
- Version
- Algorithm
- Task type
- Dataset version
- Experiment ID
- Training configuration
- Input schema
- Output schema
- Evaluation metrics
- Model artifact location
- Model size
- Creation date
- Model card
- Dependency requirements
- Deployment status

Model lifecycle statuses:

- Development
- Staging
- Production
- Archived

Features:

- Register model
- Create model version
- Compare versions
- Promote model
- Archive model
- Roll back deployment
- Download model artifacts
- Inspect model metadata
- Generate model card

Maintain immutable registered model artifacts.

Record model promotion and deployment history.

## 27. Prediction playground

Build an interactive prediction interface.

Allow users to:

- Select registered model
- Inspect expected input schema
- Enter feature values
- Upload batch prediction datasets
- Upload images for compatible models
- Enter text for compatible models
- Execute predictions
- View prediction results
- Inspect prediction probabilities
- Inspect explanations
- Export prediction results

Automatically generate input forms from the model schema.

Validate:

- Required fields
- Data types
- Numerical ranges where defined
- Categorical values
- Feature order
- Missing values
- Input dimensions

Apply the exact preprocessing pipeline used during training.

Do not train a new model during inference.

Display actual inference latency.

## 28. Model deployment

Implement a real model serving system.

Support:

- Local prediction endpoints
- REST API deployment
- Batch prediction
- Model version selection
- Model activation
- Model deactivation
- Deployment rollback

Generate endpoints similar to:

```text
POST /api/v1/deployments/{deployment_id}/predict
POST /api/v1/deployments/{deployment_id}/predict/batch
GET  /api/v1/deployments/{deployment_id}/schema
GET  /api/v1/deployments/{deployment_id}/health
```

Generate:

- cURL examples
- Python examples
- JavaScript examples
- JSON request examples
- API documentation

Implement:

- Model loading and caching
- Request validation
- Authentication
- Rate limiting
- Request timeouts
- Structured prediction responses
- Prediction logging
- Health checks

Do not simulate cloud deployment.

A deployment must represent a genuinely callable prediction service.

External cloud deployment should be optional and require explicit configuration.

## 29. Model monitoring

Create a monitoring workspace for deployed models.

Track actual:

- Prediction request count
- Successful predictions
- Failed predictions
- Average inference latency
- Median inference latency
- P95 inference latency
- Error rate
- Input feature distributions
- Prediction distributions
- Model version
- Deployment health

Implement data drift detection using appropriate methods:

- Population Stability Index
- Kolmogorov-Smirnov test
- Wasserstein distance
- Jensen-Shannon divergence
- Categorical distribution comparisons

Use suitable tests for the feature type.

Support:

- Reference dataset selection
- Monitoring window configuration
- Drift thresholds
- Feature-level drift reports
- Prediction drift
- Drift history
- Monitoring alerts

Measure model performance degradation only when actual ground-truth outcomes become available.

Do not infer accuracy degradation solely from data drift.

Provide a mechanism to associate delayed ground-truth labels with predictions.

Allow users to configure retraining recommendations.

Do not automatically replace production models without configured approval.

## 30. Model export

Support compatible model export formats:

- ONNX
- Scikit-learn pipeline artifacts
- PyTorch state dictionaries
- Safe model metadata JSON
- Preprocessing configuration
- Training configuration
- Requirements file
- Evaluation reports

Use safer serialization formats where supported.

Never load untrusted pickle or joblib files uploaded by users.

For internally generated artifacts, restrict access and validate artifact integrity.

ONNX export must be supported only for compatible models.

Verify exported ONNX predictions against the original model within documented tolerances.

Provide a downloadable inference package containing:

```text
model-package/
├── model.onnx
├── schema.json
├── metadata.json
├── model-card.md
├── requirements.txt
├── predict.py
├── example-input.json
└── README.md
```

Adjust package contents according to the actual model format.

## 31. Python SDK and CLI

Create an optional lightweight Python SDK.

Example usage:

```python
from modelforge import ModelForgeClient

client = ModelForgeClient(
    base_url="http://localhost:8000",
    api_key="YOUR_API_KEY"
)

project = client.projects.create(
    name="Customer Churn"
)

dataset = client.datasets.upload(
    project_id=project.id,
    path="customers.csv"
)

run = client.training.start(
    project_id=project.id,
    dataset_id=dataset.id,
    target="churn",
    task="classification"
)
```

Implement supported SDK operations:

- Create project
- Upload dataset
- Start training
- Inspect job status
- Retrieve evaluation results
- List models
- Execute predictions

Create a CLI with commands such as:

```bash
modelforge projects list
modelforge datasets upload customers.csv
modelforge train --target churn
modelforge jobs status JOB_ID
modelforge models list
modelforge predict MODEL_ID input.json
```

Only document commands that are actually implemented.

## 32. AI-assisted recommendations

Implement an intelligent recommendation system based on dataset analysis and training results.

Provide recommendations for:

- Suitable task types
- Candidate algorithms
- Missing-value handling
- Class imbalance
- Feature transformations
- Feature exclusions
- Evaluation metrics
- Hyperparameter search spaces
- Potential overfitting
- Potential underfitting
- Data quality issues

Use transparent rules and statistical analysis for the default recommendation engine.

Optional LLM integrations may provide natural-language explanations.

Do not require an LLM API for core functionality.

Clearly distinguish rule-based recommendations from LLM-generated explanations.

Never send private datasets to external AI services without explicit user configuration and consent.

## 33. Application routes

Create the following routes:

```text
/
/dashboard
/projects
/projects/[id]
/datasets
/datasets/[id]
/datasets/[id]/profile
/preprocessing
/features
/pipelines
/pipelines/[id]
/automl
/training
/training/[id]
/deep-learning
/computer-vision
/nlp
/forecasting
/experiments
/experiments/[id]
/leaderboard
/evaluation
/explainability
/responsible-ai
/models
/models/[id]
/deployments
/deployments/[id]
/predictions
/monitoring
/jobs
/api-playground
/settings
/docs
/about
```

Use contextual project navigation where appropriate.

Avoid duplicating identical functionality across routes.

## 34. Main dashboard

Create a professional overview dashboard.

KPI cards:

- Total projects
- Total datasets
- Completed training runs
- Registered models
- Active deployments
- Running training jobs
- Total predictions
- Average inference latency

Dashboard sections:

- Recent projects
- Recent experiments
- Training activity
- Model performance history
- Active jobs
- Dataset distribution
- Deployment health
- Monitoring alerts
- Recent model versions
- Quick actions

All dashboard statistics must originate from real application data.

Provide meaningful empty states for new installations.

## 35. UI/UX design system

Design ModelForge as a premium professional machine learning workspace.

The interface should feel like a combination of a data science notebook environment, an experiment tracking platform and a visual machine learning studio.

Do not create another generic AI chatbot interface.

Visual direction:

- Professional
- Minimalistic
- Technical
- Data-focused
- Desktop-first
- Fully responsive
- Dark and light themes
- Compact information density
- Clear visual hierarchy

Color palette:

```text
Background:       #090E1A
Workspace:        #0F172A
Surface:          #111C30
Card:             #172338
Border:           #27364D
Primary:          #14B8A6
Secondary:        #6366F1
Accent:           #38BDF8
Success:          #22C55E
Warning:          #F59E0B
Error:            #EF4444
Primary Text:     #F8FAFC
Secondary Text:   #94A3B8
```

Typography:

- Geist or Inter
- JetBrains Mono for code and technical values

Include:

- Collapsible sidebar
- Project selector
- Command palette
- Breadcrumb navigation
- Global search
- Resizable panels
- Responsive data tables
- Accessible forms
- Tooltips
- Context menus
- Skeleton loading states
- Empty states
- Toast notifications
- Error boundaries
- Keyboard navigation
- Dark and light theme support

Use Lucide icons.

Do not use emojis as application icons.

Avoid excessive gradients, glassmorphism, decorative animations and oversized marketing headings.

Prioritize usability for complex machine learning workflows.

## 36. Landing page

Create a polished product landing page.

Include:

- ModelForge branding
- Product tagline
- Interactive workflow preview
- Machine learning lifecycle explanation
- AutoML capabilities
- Visual pipeline builder preview
- Model evaluation preview
- Explainable AI features
- MLOps capabilities
- Open-source information
- Technology stack
- Getting started
- Documentation links
- GitHub repository link when configured

Use actual application screenshots after implementation.

Do not advertise fabricated accuracy improvements, training speed or user statistics.

## 37. REST API

Implement versioned REST endpoints.

```text
GET    /api/v1/health
GET    /api/v1/system
GET    /api/v1/stats
GET    /api/v1/algorithms

GET    /api/v1/projects
POST   /api/v1/projects
GET    /api/v1/projects/{id}
PATCH  /api/v1/projects/{id}
DELETE /api/v1/projects/{id}

POST   /api/v1/datasets/upload
GET    /api/v1/datasets
GET    /api/v1/datasets/{id}
DELETE /api/v1/datasets/{id}
GET    /api/v1/datasets/{id}/preview
GET    /api/v1/datasets/{id}/profile

POST   /api/v1/preprocessing/preview
POST   /api/v1/features/preview

GET    /api/v1/pipelines
POST   /api/v1/pipelines
GET    /api/v1/pipelines/{id}
PATCH  /api/v1/pipelines/{id}
DELETE /api/v1/pipelines/{id}
POST   /api/v1/pipelines/{id}/validate
POST   /api/v1/pipelines/{id}/execute

POST   /api/v1/training
POST   /api/v1/automl
GET    /api/v1/jobs
GET    /api/v1/jobs/{id}
POST   /api/v1/jobs/{id}/cancel
POST   /api/v1/jobs/{id}/retry

GET    /api/v1/experiments
GET    /api/v1/experiments/{id}
GET    /api/v1/experiments/{id}/metrics
GET    /api/v1/experiments/{id}/artifacts

POST   /api/v1/explainability
POST   /api/v1/fairness

GET    /api/v1/models
POST   /api/v1/models/register
GET    /api/v1/models/{id}
POST   /api/v1/models/{id}/promote
POST   /api/v1/models/{id}/export

GET    /api/v1/deployments
POST   /api/v1/deployments
GET    /api/v1/deployments/{id}
POST   /api/v1/deployments/{id}/predict
POST   /api/v1/deployments/{id}/predict/batch
POST   /api/v1/deployments/{id}/rollback
DELETE /api/v1/deployments/{id}

GET    /api/v1/monitoring
POST   /api/v1/monitoring/drift
POST   /api/v1/monitoring/ground-truth

GET    /api/v1/settings
PATCH  /api/v1/settings
```

Provide real-time job updates through WebSockets or Server-Sent Events.

Include:

- OpenAPI documentation
- Pagination
- Request validation
- Structured error responses
- Appropriate HTTP status codes
- Request identifiers
- Authentication
- Authorization
- Rate limiting

## 38. API playground

Create an integrated developer API playground.

Features:

- Endpoint selection
- HTTP method selection
- JSON request editor
- Request header configuration
- API key configuration
- Execute request
- Response status
- Response time
- Formatted JSON response
- Copy request
- Copy response
- Generated cURL
- Generated Python
- Generated JavaScript

Restrict requests to configured ModelForge endpoints.

Do not provide unrestricted server-side URL fetching.

## 39. Database design

Implement database models for:

- Users where authentication is enabled
- Workspaces
- Projects
- Datasets
- Dataset versions
- Dataset profiles
- Pipelines
- Pipeline versions
- Training jobs
- Experiments
- Experiment runs
- Hyperparameter trials
- Evaluation results
- Model registry
- Model versions
- Model artifacts
- Deployments
- Prediction logs
- Ground-truth records
- Monitoring reports
- Drift alerts
- Activity logs
- Application settings

Use appropriate:

- Primary keys
- Foreign keys
- Indexes
- Unique constraints
- Transactions
- Database migrations

Store large datasets and model artifacts outside the relational database.

Maintain artifact metadata and integrity hashes in the database.

Support SQLite for lightweight local development.

Support PostgreSQL for full deployment.

## 40. Security and privacy

Implement:

- Secure authentication
- Password hashing where accounts are enabled
- Project ownership validation
- API key authentication
- Input validation
- Safe file uploads
- File size restrictions
- Path traversal prevention
- Safe archive extraction
- SQL injection prevention
- Configurable CORS
- Rate limiting
- Request timeouts
- Training resource limits
- Secure environment configuration
- Artifact integrity validation
- Structured audit logs

Prevent:

- Arbitrary code execution
- Unsafe model deserialization
- Unauthorized dataset access
- Unauthorized model access
- Unbounded training workloads
- Server-side request forgery
- Sensitive information leakage

Do not log raw private datasets or sensitive prediction inputs by default.

Allow users to delete datasets and associated artifacts.

Document data retention behavior.

Do not transmit datasets to external services without explicit configuration.

## 41. Sample datasets

Provide reproducible demonstration datasets.

Use suitable publicly available or appropriately licensed datasets.

Suggested examples:

- Iris classification
- Breast cancer diagnostic dataset for educational use only
- Wine classification
- Diabetes regression dataset for educational use only
- Handwritten digits
- Synthetic customer churn
- Synthetic sales forecasting
- Synthetic customer segmentation
- Synthetic anomaly detection
- Small text classification dataset

Clearly label synthetic datasets.

Document dataset sources and licenses.

Provide a seed command that creates demonstration projects and optionally executes real training runs.

Do not populate fake model metrics or fabricated experiment results.

## 42. Repository structure

Create a monorepo similar to:

```text
ModelForge/
├── frontend/
│   ├── app/
│   ├── components/
│   │   ├── dashboard/
│   │   ├── datasets/
│   │   ├── pipelines/
│   │   ├── training/
│   │   ├── experiments/
│   │   ├── evaluation/
│   │   ├── explainability/
│   │   ├── models/
│   │   ├── monitoring/
│   │   └── ui/
│   ├── hooks/
│   ├── stores/
│   ├── lib/
│   ├── types/
│   ├── public/
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── workers/
│   │   └── main.py
│   ├── migrations/
│   ├── tests/
│   └── requirements/
├── ml-engine/
│   ├── datasets/
│   ├── preprocessing/
│   ├── features/
│   ├── algorithms/
│   ├── automl/
│   ├── optimization/
│   ├── deep_learning/
│   ├── computer_vision/
│   ├── nlp/
│   ├── forecasting/
│   ├── evaluation/
│   ├── explainability/
│   ├── fairness/
│   ├── registry/
│   ├── inference/
│   ├── monitoring/
│   └── tests/
├── sdk/
│   └── python/
├── cli/
├── datasets/
│   └── sample/
├── artifacts/
├── scripts/
├── docs/
├── deployment/
├── .github/
│   └── workflows/
├── docker-compose.yml
├── .env.example
├── .gitignore
├── Makefile
├── README.md
├── CONTRIBUTING.md
├── SECURITY.md
├── CHANGELOG.md
└── LICENSE
```

Use valid Python package names and installable package configurations.

Adjust the structure when technically necessary.

Do not commit generated model artifacts, uploaded datasets, credentials or large dependency caches.

## 43. Testing requirements

Implement comprehensive automated tests.

### Data processing tests

- Dataset parsing
- Schema inference
- Missing-value handling
- Categorical encoding
- Numerical scaling
- Feature engineering
- Dataset splitting
- Data leakage prevention

### Machine learning tests

- Classification training
- Regression training
- Clustering
- Anomaly detection
- Cross-validation
- Hyperparameter optimization
- Model evaluation
- Reproducibility
- Model serialization
- Prediction consistency

### Deep learning tests

- Network architecture validation
- Training loop
- Loss calculation
- Checkpoint saving
- Checkpoint loading
- CPU inference
- Early stopping

### MLOps tests

- Experiment tracking
- Model registration
- Model versioning
- Deployment creation
- Prediction endpoints
- Model rollback
- Monitoring calculations
- Drift detection

### Security tests

- Unauthorized access
- Unsafe file uploads
- Invalid archive extraction
- Invalid prediction inputs
- Resource limits
- API authentication
- Unsafe artifact loading

### Frontend tests

- Dataset upload
- Dataset preview
- Pipeline editing
- Training configuration
- Job progress
- Model comparison
- Prediction playground
- Error handling

### End-to-end tests

Verify:

```text
Create Project
→ Upload Dataset
→ Profile Dataset
→ Configure AutoML
→ Train Candidate Models
→ Evaluate Best Model
→ Explain Predictions
→ Register Model
→ Deploy Model
→ Execute Prediction
→ View Monitoring Metrics
```

Use small deterministic datasets for CI.

Run all available tests.

Report skipped tests and unsupported environments.

Do not claim untested functionality is verified.

## 44. Performance and resource optimization

Implement:

- Background training workers
- Configurable CPU limits
- Memory-aware dataset processing
- Dataset sampling
- Lazy loading
- Model caching
- Efficient batch predictions
- Pagination
- Chunked file processing
- Artifact compression where appropriate
- Training time budgets
- Trial limits
- Early stopping
- Job cancellation

Prevent nested parallelism from exhausting CPU resources.

Set conservative defaults for older hardware.

Provide configurable maximum dataset sizes.

Do not promise specific training speeds without measurements.

## 45. Deployment modes

### Mode A — Lightweight local development

Run:

- Next.js frontend
- FastAPI backend
- SQLite
- Local training worker
- Scikit-learn
- Local artifact storage

This mode must work without Redis, PostgreSQL or GPU hardware.

### Mode B — Full self-hosted platform

Run:

- Next.js
- FastAPI
- PostgreSQL
- Redis
- Celery workers
- MLflow
- Machine learning engine
- Persistent artifact storage

Use Docker Compose.

### Mode C — Public web deployment

Deploy the frontend to Vercel or a compatible frontend hosting platform.

Deploy the backend and training workers to a compatible persistent compute environment.

Use configurable backend URLs.

Do not assume Vercel can execute long-running model training jobs or host persistent Celery workers.

### Mode D — Optional GPU training

Provide documented GPU configuration for supported environments.

Detect compatible hardware and dependencies.

Do not enable GPU execution unless verified.

### Public demonstration mode

Provide a resource-limited public demo with:

- Small sample datasets
- Limited training algorithms
- Restricted training budgets
- Limited concurrent jobs
- Safe prediction workloads

Clearly identify demonstration restrictions.

## 46. DevOps and CI/CD

Create:

- Frontend Dockerfile
- Backend Dockerfile
- Worker Dockerfile where required
- Docker Compose configuration
- Environment variable templates
- Dependency lockfiles
- Database initialization scripts
- Database migration scripts
- Development startup scripts
- Production startup scripts
- GitHub Actions workflows

Provide commands:

```bash
make setup
make dev
make test
make build
make seed
make train-demo
make migrate
make docker-up
make docker-down
make clean
```

Provide equivalent manual commands.

CI should verify:

- Python formatting
- Python linting
- Python tests
- TypeScript checks
- Frontend tests
- Frontend build
- Backend import and startup
- Small reproducible model training
- Prediction endpoint smoke test

Do not include deployment credentials in the repository.

## 47. Documentation

Create a professional GitHub README containing:

- ModelForge branding
- Project introduction
- Features
- Machine learning lifecycle
- Architecture diagram
- Actual application screenshots
- Technology stack
- Supported algorithms
- Installation instructions
- Hardware requirements
- Lightweight installation
- Full installation
- AutoML tutorial
- Pipeline builder tutorial
- Model deployment tutorial
- API examples
- Python SDK examples
- CLI examples
- Security considerations
- Scientific and statistical limitations
- Deployment instructions
- Troubleshooting
- Contribution guidelines
- Roadmap
- License

Create additional documentation:

```text
docs/
├── architecture.md
├── installation.md
├── datasets.md
├── preprocessing.md
├── feature-engineering.md
├── automl.md
├── algorithms.md
├── hyperparameter-optimization.md
├── pipeline-builder.md
├── deep-learning.md
├── computer-vision.md
├── nlp.md
├── forecasting.md
├── experiment-tracking.md
├── evaluation.md
├── explainability.md
├── responsible-ai.md
├── model-registry.md
├── deployment.md
├── monitoring.md
├── api-reference.md
├── python-sdk.md
├── cli.md
├── security.md
└── troubleshooting.md
```

Use accurate technical explanations.

Reference official library documentation.

Do not fabricate academic citations, badges, screenshots or performance claims.

Use MIT as the default license for original project code.

Document third-party dependency and dataset licenses separately.

Project author: Amjad Azward.

## 48. Branding

Project name: ModelForge

Tagline: From raw data to intelligent models.

Category: Artificial Intelligence, Machine Learning, AutoML and MLOps

Business model: Free and open source

Create:

- Original SVG logo
- Favicon
- Application icon
- Open Graph metadata
- Social sharing preview
- Consistent product branding

Design a geometric logo inspired by neural connections, model layers or a transformation pipeline.

Use a professional teal and indigo visual identity.

Do not copy existing AI company logos.

## 49. Implementation phases

### Phase 1 — Foundation

- Inspect the development environment
- Verify hardware compatibility
- Configure repository
- Initialize frontend and backend
- Configure database
- Implement project management

### Phase 2 — Dataset intelligence

- Implement dataset uploads
- Implement dataset preview
- Implement data profiling
- Implement EDA
- Implement preprocessing

### Phase 3 — Core machine learning

- Implement classification
- Implement regression
- Implement clustering
- Implement baseline models
- Implement evaluation metrics
- Implement model persistence

### Phase 4 — AutoML

- Implement candidate model selection
- Implement cross-validation
- Implement hyperparameter optimization
- Implement job orchestration
- Implement model leaderboard

### Phase 5 — Visual pipeline builder

- Implement React Flow editor
- Implement pipeline validation
- Implement backend execution
- Implement reusable pipeline templates

### Phase 6 — Explainable AI

- Implement SHAP
- Implement permutation importance
- Implement compatible LIME explanations
- Implement fairness evaluation
- Implement model cards

### Phase 7 — MLOps

- Implement experiment tracking
- Implement model registry
- Implement model versioning
- Implement deployment
- Implement prediction playground
- Implement model monitoring

### Phase 8 — Advanced AI modules

- Implement deep learning studio
- Implement computer vision
- Implement NLP
- Implement forecasting
- Implement anomaly detection

### Phase 9 — Developer tools

- Implement API playground
- Implement model export
- Implement Python SDK
- Implement CLI
- Implement documentation

### Phase 10 — Integration and deployment

- Connect all frontend features to real backend services
- Run automated tests
- Resolve implementation errors
- Optimize resource usage
- Configure Docker
- Configure CI/CD
- Prepare deployment
- Complete documentation

Continue autonomously through the phases.

Maintain a working application after each phase.

Create an implementation status document and update it as features are completed.

If a complex optional module cannot be completed correctly, explicitly mark it unavailable or unfinished.

Never replace unfinished machine learning functionality with simulated results.

## 50. Code quality requirements

- Use clean modular architecture.
- Use meaningful names.
- Use Python type annotations.
- Use TypeScript strict mode.
- Avoid duplicated logic.
- Avoid unnecessary dependencies.
- Avoid excessive comments.
- Use reusable components.
- Validate inputs.
- Handle errors properly.
- Use deterministic seeds where appropriate.
- Preserve reproducibility.
- Prevent data leakage.
- Avoid hardcoded credentials.
- Avoid fake training logs.
- Avoid fake metrics.
- Avoid mock APIs in the final application.
- Avoid nonfunctional buttons.
- Avoid placeholder core features.
- Do not overwrite unrelated existing files.

## 51. Final acceptance criteria

The project is complete when:

- The frontend builds successfully.
- The backend starts successfully.
- Projects can be created and managed.
- Datasets can be uploaded and previewed.
- Dataset profiling produces real statistics.
- Preprocessing pipelines work correctly.
- Data leakage prevention is verified.
- Classification models can be trained.
- Regression models can be trained.
- Clustering models can be trained.
- AutoML compares real candidate models.
- Hyperparameter optimization executes real trials.
- Training jobs can be monitored and cancelled.
- Experiment results are persisted.
- Model evaluation uses actual predictions.
- The model leaderboard displays real results.
- Supported explainability methods generate real explanations.
- Models can be registered and versioned.
- Models can be deployed to callable prediction endpoints.
- Predictions use the original preprocessing pipeline.
- Monitoring displays actual prediction activity.
- Drift detection uses real reference and current data.
- Supported model exports are validated.
- CPU-only mode works.
- Resource limits are enforced.
- Core automated tests pass.
- Documentation is complete.
- Deployment instructions are accurate.
- No core functionality relies on fabricated data.

Advanced modules must be reported individually as completed, tested, untested or unavailable.

## 52. Final delivery report

After implementation, provide:

1. Completed project summary.
2. Final repository structure.
3. Implemented features.
4. Supported machine learning algorithms.
5. Supported deep learning architectures.
6. Technology stack and dependency versions.
7. Hardware compatibility status.
8. Actual training results from demonstration datasets.
9. Model evaluation results.
10. Data leakage prevention verification.
11. Experiment tracking verification.
12. Model deployment verification.
13. Prediction endpoint examples.
14. Frontend and backend build results.
15. Automated test results.
16. Local startup commands.
17. Docker deployment instructions.
18. Public hosting instructions.
19. Known limitations.
20. Unfinished or unverified functionality.

Clearly distinguish implemented, tested, untested and unavailable functionality.

Do not claim enterprise readiness, production readiness or guaranteed model accuracy without appropriate verification.

Start building ModelForge now.

Create the complete working repository, implement genuine machine learning workflows, execute available tests, resolve errors and deliver a functional AutoML and MLOps platform rather than returning only an implementation plan.