FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim
WORKDIR /srv
COPY pyproject.toml uv.lock ./
COPY sdk ./sdk
RUN uv sync --locked --no-dev --extra server --no-editable && useradd -m forge && mkdir storage && chown forge storage
COPY backend/app ./backend/app
ENV PYTHONPATH=/srv/backend PATH="/srv/.venv/bin:$PATH" FORGE_HOME=/srv/storage
USER forge
CMD ["uvicorn","app.main:app","--host","0.0.0.0","--port","8000"]
