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
