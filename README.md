# The Research Desk

**Multi-Agent Investment Intelligence & Debate Engine**

> **Disclaimer:** The Research Desk is an AI-assisted research and education tool. It does not guarantee returns and does not replace professional financial advice or the user's own judgment.

## Architecture Overview

- **Frontend:** Next.js, TypeScript, Tailwind CSS (`frontend/`)
- **Backend:** FastAPI, Python, Pydantic (`backend/`)
- **Orchestration (Phase 3+):** LangGraph
- **Persistence & Retrieval:** PostgreSQL + `pgvector`
- **Cache:** Redis
- **Infrastructure:** Docker Compose (`docker-compose.yml`)

## Environment Setup

1. Copy `.env.example` to `.env` (already pre-populated for local development):
   ```powershell
   Copy-Item .env.example .env
   ```
2. Start PostgreSQL (`pgvector`) and Redis via Docker Compose:
   ```powershell
   docker compose up -d
   ```

## Backend Setup (`backend/`)

Using `uv`:
```powershell
cd backend
uv sync --extra dev
uv run uvicorn app.main:app --reload --port 8000
```

Lint and test:
```powershell
cd backend
uv run ruff check .
uv run pytest
```

## Frontend Setup (`frontend/`)

```powershell
cd frontend
npm install
npm run dev
```

Lint, typecheck, and build:
```powershell
cd frontend
npm run lint
npx tsc --noEmit
npm run build
```

## Health Endpoints

- `GET /health` — FastAPI liveness probe
- `GET /api/health` — Readiness probe checking PostgreSQL, `pgvector`, and Redis
