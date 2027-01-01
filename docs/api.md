# API and automation

Start the API first. Browse the REST schema in [FastAPI Docs](http://127.0.0.1:8000/docs). Paths are relative to /api/v1. Resource IDs are strings. List resources with an optional project query. Preview accepts offset and limit. Stream progress with GET /jobs/{id}/events or poll GET /jobs/{id}.

## Python

Use the installed .venv/bin/python interpreter. This example runs a real seeded experiment.

```python
from modelforge import Client

client = Client()
experiment = client.seed(train=True)
model = client.request("models/register", {
    "experiment": experiment["id"], "name": "demo"
})
endpoint = client.request("deployments", {"model": model["id"]})
print(endpoint["id"])
print(client.predict(endpoint["id"], [
    {"a": 0, "b": 1, "c": 0, "d": 1, "e": 0}
]))
```

For a custom table use the following.

```python
project = client.project("Retention")
dataset = client.upload(project["id"], "customers.csv")
run = client.train(dataset["id"], "churn", task="classification", folds=3)
status = client.job(run["id"])
if status["status"] == "complete":
    print(client.results(status["experiment"])["metrics"])
```

## HTTP and CLI

Set ID to the deployed endpoint ID from the first example.

```sh
curl -fsS "http://127.0.0.1:8000/api/v1/deployments/$ID/predict" \
  -H "X-API-Key: $FORGE_KEY" -H "Content-Type: application/json" \
  -d '{"rows":[{"a":0,"b":1,"c":0,"d":1,"e":0}]}'

source .venv/bin/activate
modelforge projects
modelforge create Retention
modelforge upload "$PROJECT_ID" customers.csv
modelforge train "$DATASET_ID" churn
modelforge job "$JOB_ID"
modelforge results "$EXPERIMENT_ID"
modelforge models
modelforge predict "$ID" rows.json
```

Substitute IDs from each preceding response. rows.json contains a JSON array of objects. Requests to the HTTP API wrap the array in a rows property.

## Exports

POST /models/{id}/export checks the digest and loads the model before returning bytes. Scikit-learn models include preprocessing inside the skops pipeline. The neural ZIP contains weights.pt and, for MLPs, features.skops. Keep the experiment JSON including configuration, feature order, class labels and dimensions alongside the ZIP. Use the matching environment and repository revision. Portable ONNX export is unavailable.

## Vercel cloud API

The browser lab and private cloud workspace are separate from the Python service. The Vercel project uses a private Blob store and a production-only FORGE_CLOUD_KEY. Never include this key in a NEXT_PUBLIC variable, URL, screenshot or commit. The UI keeps the entered key in memory. Each credential controls one private model library. The owner can issue and revoke member keys. The cloud service uses bearer keys without password recovery or third-party sign-in.

Send the key as X-API-Key to /api/cloud on the Vercel origin. GET lists up to 1,000 model IDs. POST accepts these JSON objects.

| Action | Body |
| --- | --- |
| Train | `{"algorithm":"forest","csv":"...CSV text including header..." }` |
| Inspect | `{"id":"MODEL_ID"}` |
| Predict | `{"id":"MODEL_ID","values":[1,2]}` with numbers in the original column order |
| Batch prediction | `{"id":"MODEL_ID","rows":[[1,2],[3,4]]}` for a two-feature classifier |
| Delete | `{"id":"MODEL_ID","action":"delete"}` |

Allowed algorithm identifiers are logistic, neighbors, tree, forest and svm. The API limits JSON text to 250,000 characters. Models include scaling parameters, field names and test counts. Nearest-neighbor models retain standardized training records and labels, which may be reversible. Use non-sensitive data only. Delete models explicitly when finished. Private Blob storage and serverless calls count toward provider quotas. The cloud workspace does not provide long-running background training or the Python registry.


### Membership and result pages

In [Cloud workspace](https://model-forge-three.vercel.app/cloud), enter the owner key and expand **Manage member accounts**. Choose a name and issue a key. Store the key securely when it appears. Someone with that credential can read, publish or delete models in its workspace. Clearing the key or leaving the page removes it from the UI. Never put keys in URLs.

The owner can POST to /api/accounts with the same X-API-Key header. Send an action of `create` with a name to receive an ID and one-time key, `list` to see member IDs, or `revoke` with an ID to invalidate access. Revocation retains the private objects and existing public reports. Remove published reports and stored models before revoking a member if you want them deleted too.

For an active model, expand **Share evaluation** and select **Publish results**. Share the resulting link only with intended viewers. Anyone with the URL can see the algorithm, feature count, held-out counts and accuracy. This page omits names, inputs, training data, model weights and inference access. Choose **Unpublish** to disable the page. Republishing reuses the URL. Deleting the model also unpublishes it.

The equivalent POST actions on /api/cloud are `publish` and `unpublish`, each with the model ID in the id field. PDF downloads run in the browser and do not publish results.


### Batch input rules

Send 1–500 rows in training feature order. The endpoint validates the entire batch and returns a results array in the same order. Each result includes score and prediction at threshold 0.5. Invalid batches return HTTP 422 without partial predictions. Use the existing member or owner key and keep the total JSON body within the request limit.

The cloud form accepts a CSV up to 200,000 bytes. Include a header row with exactly the original feature names, in any order, without the target. The browser puts the columns back into training order and checks numeric values before submission. Blank cells and values outside ±10 billion are rejected. Use non-sensitive data. Inputs are transmitted when you run the batch.
