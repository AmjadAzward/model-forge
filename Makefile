export PYTHONPATH := backend
BIN := .venv/bin
.PHONY: setup deep dev api test build seed train-demo migrate docker-up docker-down clean browser
setup:
	uv sync --locked --python 3.12
	npm ci --prefix frontend
deep:
	uv sync --locked --extra deep
api:
	$(BIN)/uvicorn app.main:app --host 127.0.0.1
dev:
	@$(BIN)/uvicorn app.main:app & api_pid=$$!; trap 'kill $$api_pid 2>/dev/null || true' EXIT INT TERM; npm --prefix frontend run dev -- -H 127.0.0.1
test:
	$(BIN)/ruff check backend sdk
	$(BIN)/ruff format --check backend sdk
	$(BIN)/pytest -q
	npm --prefix frontend run check
browser:
	npm --prefix frontend test
build:
	npm --prefix frontend run build
seed train-demo:
	$(BIN)/modelforge $@
migrate:
	$(BIN)/python -c 'from app.store import db,meta; meta.create_all(db)'
docker-up:
	docker compose up --build -d
docker-down:
	docker compose down
clean:
	rm -rf frontend/.next frontend/test-results .pytest_cache .ruff_cache
