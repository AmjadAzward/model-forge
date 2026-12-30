# Running ModelForge

## Local

Install uv, Python 3.12 and Node.js 24 with npm. From the repository root run the following commands in a POSIX shell.

```sh
uv sync --locked --python 3.12
npm ci --prefix frontend
export PYTHONPATH=backend
.venv/bin/uvicorn app.main:app --host 127.0.0.1
# In another shell
npm --prefix frontend run dev -- -H 127.0.0.1
```

The first Python import can take a while on a fresh Mac installation. Wait for /api/v1/health on port 8000. Visit http://localhost:3000 in the browser. Use a single API process because startup marks interrupted local jobs failed. Job retries start new runs. SQLite and artifacts default to storage/ relative to the server working directory. Back up both together with the app stopped.

To add neural training, run `uv sync --locked --extra deep` before starting the API. This can download large wheels. CPU is the only supported training device. CUDA and MPS detection in Settings reports availability only. Use `uv sync --locked` to return to the lightweight profile.

| Variable | Purpose |
| --- | --- |
| FORGE_HOME | Private artifact directory and default SQLite location |
| FORGE_WORKERS | Local job concurrency, default 1 |
| FORGE_MEMORY_MB | Per-process RSS threshold in MiB, default 1500 |
| FORGE_ORIGINS | Comma-separated exact browser origins |
| FORGE_KEY | Optional shared key sent in X-API-Key |
| FORGE_API | CLI and SDK base URL including /api/v1/ |
| NEXT_PUBLIC_API_URL | Browser API base including /api/v1 without a trailing slash, set at build time |
| DATABASE_URL | SQLAlchemy URL, optional PostgreSQL via postgresql+psycopg |
| FORGE_BROKER | Redis broker URL for Celery mode |

Export variables in the local shell. Compose reads .env automatically for its configured variables. Settings accepts a shared API key. When key authentication is active, the standalone API docs require the header too.

## Docker Compose

Copy .env.example to .env and set POSTGRES_PASSWORD to a unique random alphanumeric value. Use `docker compose up --build -d`, then `docker compose logs -f api worker`. Run `docker compose exec api modelforge train-demo` to verify the queue. Shut down with `docker compose down`. Named volumes preserve metadata and artifacts. The Compose profile excludes PyTorch and uses one Celery worker. Broker interruptions can leave jobs requiring manual intervention. The API creates missing tables on startup. The migrate target only initializes the schema.

## Hosting constraints

The Next.js project root is frontend. Set NEXT_PUBLIC_API_URL before building. Run the backend and workers on persistent compute with private shared storage, PostgreSQL and Redis. Account for the browser resolving localhost on its own device. Use HTTPS and set the exact frontend origin on the API. Keep both services behind a trusted access layer. See [security](../SECURITY.md) before considering network exposure. Public multi-user deployment is unfinished.

## Troubleshooting

- If the web app cannot connect, verify the API URL, frontend origin, key and health route.
- If a training job fails, inspect the error and trial table. Check class counts, remove incompatible columns, reduce folds, or reduce feature expansion.
- If an artifact fails its digest check, restore a consistent backup or retrain. Avoid changing the loader trust list.
- Missing browser binaries can be installed from frontend with `npx playwright install chromium`.
