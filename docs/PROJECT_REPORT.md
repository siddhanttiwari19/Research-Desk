# THE RESEARCH DESK

### Multi-Agent Investment Intelligence & Debate Engine

---

## Project Description

**THE RESEARCH DESK** is an evidence-grounded multi-agent investment research system that turns a company name, stock ticker, or research question into a structured, traceable investment thesis in seconds. Manual equity research requires gathering fragmented financial statements, price charts, news headlines, and peer metrics while reconciling conflicting claims; this system automates that investigation for retail investors, analysts, and finance learners.

The platform is built with a **Python + FastAPI** backend, **LangGraph** for multi-agent orchestration, **Pydantic** for strict schema validation, **PostgreSQL + pgvector** for persistence, **Redis** for caching, and **Next.js + TypeScript** alongside **Streamlit** for interactive dashboards. A replaceable model layer supports OpenAI structured outputs while falling back cleanly to deterministic rule-based synthesis when no API key is configured.

The defining design choice is **evidence grounding with structured disagreement**. Rather than producing a generic AI summary or a single buy/sell label, every claim is tagged as `FACT`, `CALCULATION`, `INTERPRETATION`, or `THESIS`, linked to source URLs and timestamps, tested for cross-agent contradictions, debated by opposing **Bull** and **Bear** agents before a neutral **Judge**, and scored with a transparent **0–100 Research Confidence Score**.

---

## Objectives

- **Automate** multi-source company data collection (financials, OHLCV price history, news, and SEC EDGAR filings) into a unified, validated pipeline.
- **Demonstrate** parallel multi-agent orchestration using LangGraph across Financial, News, Technical, and Competitor specialist agents.
- **Separate** verifiable `FACT` and `CALCULATION` records from `INTERPRETATION` and `THESIS` statements using explicit evidence IDs.
- **Surface** cross-source contradictions, opposing Bull-vs-Bear arguments, and a transparent 0–100 Research Confidence Score without fabricating numbers or promising returns.
- **Maintain** a low-friction setup that runs with keyless public data sources, degrades gracefully when optional APIs or databases are offline, and deploys via Docker or Streamlit Cloud.

---

## Key Features

- **Multi-Agent Parallel Investigation**: Executes Financial, News, Technical, and Competitor agents concurrently through a typed LangGraph workflow.
- **Evidence Grounding & Traceability**: Assigns `EV-*` IDs with source URLs, dates, retrieval timestamps, and reliability scores to every finding.
- **Contradiction Detection Engine**: Flags narrative-vs-metric, technical-vs-news, numerical, and stale-data conflicts instead of hiding them.
- **Bull vs. Bear Debate & Judge**: Builds ranked, evidence-cited positive and negative cases adjudicated by a neutral Judge Agent.
- **Transparent Research Confidence (0–100)**: Scores six measurable dimensions (completeness, quality, freshness, agreement, consistency, clarity) with explanations.
- **Risk & Catalyst Radar**: Extracts categorized business, financial, market, regulatory, and governance risks alongside material catalysts.
- **Research Memory & Change Tracking**: Persists completed runs and highlights metric deltas, verdict shifts, and new risks across runs.
- **Dual Dashboard Interfaces**: Provides both a Next.js + TypeScript terminal and a Streamlit Cloud app with interactive charts.

---

## Use Cases / Scenarios

### Scenario 1: Retail Investor Evaluating a Large-Cap Stock
Aarav, a long-term retail investor, wants to evaluate **Reliance Industries (`RELIANCE.NS`)** without spending hours reading multiple financial portals. He enters `RELIANCE.NS` into The Research Desk, and within seconds receives a price trajectory chart, YoY revenue and margin calculations, recent news catalysts, a Bull-vs-Bear debate, and an 81.9/100 Research Confidence breakdown.

### Scenario 2: Equity Analyst Checking for Conflicting Signals
Meera, a junior equity analyst, notices upbeat media coverage around **Tata Consultancy Services (`TCS`)** and wants to verify whether fundamentals and price action agree. She submits `TCS`, and the Contradiction Engine automatically highlights any divergence between headline sentiment, technical trend regime, and trailing financial growth, giving her specific open questions to investigate.

### Scenario 3: Portfolio Reviewer Tracking What Changed Over Time
Rohan, a portfolio reviewer, re-runs research on a company he analyzed last month to see if his thesis still holds. Using the Research Memory view, he immediately sees material metric deltas (≥ 5% price or margin moves), newly surfaced risks, and whether the Judge Agent's verdict shifted since the prior run.

---

## Technical Architecture

### Architecture Overview

```mermaid
flowchart TD
    User["User (Next.js / Streamlit UI)"] --> API["FastAPI Backend & Orchestrator (LangGraph)"]
    API --> DataLayer["Data Layer (Yahoo Finance, News RSS/NewsAPI, SEC EDGAR)"]
    DataLayer --> Cache["Redis Cache"]
    API --> Specialists["Parallel Agents: Financial | News | Technical | Competitor"]
    Specialists --> Evidence["Evidence Normalizer & Contradiction Engine"]
    Evidence --> Debate["Bull Agent <-> Bear Agent -> Judge Agent"]
    Debate --> Synthesis["Risk Agent -> Thesis Agent -> Confidence Scorer"]
    Synthesis --> LLM["Replaceable LLM Layer (OpenAI / Deterministic Fallback)"]
    Synthesis --> DB["PostgreSQL + pgvector (Research Memory)"]
    Synthesis --> User
```

*Caption: System architecture showing the user interface, FastAPI/LangGraph orchestrator, external data sources, specialist agents, debate/synthesis pipeline, and PostgreSQL/Redis persistence.*

### System Components

- **Frontend (`frontend/`, `streamlit_app.py`)**: Next.js 15 + TypeScript + Recharts dashboard and a standalone Streamlit + Plotly app for interactive research visualization.
- **API & Orchestrator (`backend/app/main.py`, `backend/app/graph/orchestrator.py`)**: FastAPI REST endpoints and a LangGraph `StateGraph` coordinating parallel agent execution and completeness validation.
- **Data Layer (`backend/app/data_sources/`, `backend/app/services/data_layer.py`)**: Unified provider abstraction for Yahoo Finance (`yfinance` + `v8/finance/chart` fallback), Composite News (NewsAPI, Yahoo Finance, Google News RSS), and SEC EDGAR filings.
- **Specialist & Debate Agents (`backend/app/agents/`)**: Modular Pydantic-validated agents for Financial, News, Technical, Competitor, Evidence, Contradiction, Bull, Bear, Judge, Risk, Thesis, and Confidence scoring.
- **Replaceable LLM Layer (`backend/app/llm/`)**: `LLMClient` interface with `OpenAILLMClient` (structured JSON-schema outputs with retries) and `NoOpLLMClient` deterministic fallback.
- **Persistence & Cache (`backend/app/models/`, `backend/app/services/memory_service.py`, `cache.py`)**: PostgreSQL + `pgvector` for research runs and evidence, plus Redis for TTL-based API response caching.

### Data Flow

1. The user enters a company name, ticker, or research question in the **Next.js** or **Streamlit** UI.
2. **FastAPI** / **LangGraph Orchestrator** parses the query, resolves the ticker, and calls the **Data Layer** (checking **Redis Cache** first).
3. **Financial, News, Technical, and Competitor Agents** execute in parallel on the retrieved `CompanyDataSnapshot`.
4. **Evidence Normalizer** assigns `EV-*` IDs and links findings, then **Contradiction Engine** flags cross-agent or numerical conflicts.
5. **Bull Agent** and **Bear Agent** build opposing evidence-cited cases in parallel, which the **Judge Agent**, **Risk Agent**, **Thesis Agent**, and **Confidence Scorer** synthesize.
6. The final `ResearchState` is persisted to **PostgreSQL + pgvector** (for change tracking) and returned to the user dashboard.

---

## Project Workflow

1. **Milestone 1: Environment & Foundations**
   - Activity 1.1: Initialize repository and Docker Compose infrastructure
   - Activity 1.2: Configure FastAPI health endpoints and Pydantic settings
2. **Milestone 2: Data Layer & Caching**
   - Activity 2.1: Define PostgreSQL + pgvector ORM models and Redis cache
   - Activity 2.2: Implement Yahoo Finance, News, and SEC EDGAR providers
3. **Milestone 3: Specialist Agents & LLM Layer**
   - Activity 3.1: Build replaceable LLM abstraction with deterministic fallback
   - Activity 3.2: Implement Financial, Technical, News, and Competitor agents
4. **Milestone 4: LangGraph Orchestrator & Evidence Grounding**
   - Activity 4.1: Build parallel LangGraph StateGraph and completeness validation
   - Activity 4.2: Implement EvidenceAgent normalization and ID linking
5. **Milestone 5: Contradiction Engine & Bull/Bear/Judge Debate**
   - Activity 5.1: Implement ContradictionAgent conflict detectors
   - Activity 5.2: Implement BullAgent, BearAgent, and JudgeAgent
6. **Milestone 6: Risk, Thesis, Confidence & Research Memory**
   - Activity 6.1: Implement RiskAgent, ThesisAgent, and ConfidenceScorer
   - Activity 6.2: Implement ResearchMemoryService and run-over-run diffing
7. **Milestone 7: Frontend Dashboards (Next.js & Streamlit)**
   - Activity 7.1: Build Next.js + TypeScript + Recharts research terminal
   - Activity 7.2: Build Streamlit Cloud entrypoint with Plotly charts
8. **Milestone 8: Testing, Hardening & Deployment**
   - Activity 8.1: Add failure-mode hardening tests and offline evaluation suite
   - Activity 8.2: Containerize with Docker and deploy to Streamlit Cloud

---

## Prerequisites

### Technical Knowledge
- Python 3.11+ and async programming basics
- TypeScript / React basics (for Next.js frontend)
- REST APIs and environment variable management (`.env`)

### Software Requirements
- **Python 3.12** with **uv** package manager
- **Node.js 22+** and **npm** (for Next.js frontend)
- **Docker Desktop** (for PostgreSQL + `pgvector` and Redis containers)
- **Git** and a modern web browser

### API / Account Requirements
- **No API keys strictly required**: Yahoo Finance, Google News RSS, SEC EDGAR, and deterministic agent mode work free without sign-up.
- **OpenAI API Key (`OPENAI_API_KEY`)**: Optional/recommended for live LLM synthesis (from `platform.openai.com`).
- **NewsAPI Key (`NEWS_API_KEY`)**: Optional for expanded news coverage.

---

## Milestones & Activities

### Milestone 1: Environment & Foundations
Establish the repository structure, `.env` configuration, Docker Compose services, and FastAPI health checks.

#### Activity 1.1: Initialize repository and Docker Compose infrastructure
Create `.env.example`, `.gitignore`, and `docker-compose.yml` defining `pgvector/pgvector:pg16` and `redis:7-alpine` with healthchecks. Always keep real keys in `.env` (never commit `.env`).

```yaml
services:
  postgres:
    image: pgvector/pgvector:pg16
    ports: ["5432:5432"]
  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]
```
*Caption: Core database and cache services in `docker-compose.yml`.*

#### Activity 1.2: Configure FastAPI health endpoints and Pydantic settings
Load environment variables via `BaseSettings` in `backend/app/core/config.py` and expose `GET /health` and `GET /api/health` in `backend/app/api/routes/health.py` to verify PostgreSQL, `pgvector`, and Redis status.

**Checkpoint:** Running `uvicorn app.main:app` returns HTTP 200 on `/health` and `/api/health`.

---

### Milestone 2: Data Layer & Caching
Build the database schema, Redis JSON cache, and real market/news/filing providers.

#### Activity 2.1: Define PostgreSQL + pgvector ORM models and Redis cache
Define `Company`, `ResearchRun`, `Evidence` (with `Vector(1536)`), `NewsArticle`, `FinancialMetric`, `TechnicalMetric`, and `Competitor` in `backend/app/models/entities.py`, and implement `CacheService` in `backend/app/services/cache.py` with graceful bypass when Redis is offline.

#### Activity 2.2: Implement Yahoo Finance, News, and SEC EDGAR providers
Implement `YahooFinanceProvider` (with `v8/finance/chart` and `v1/finance/search` HTTP fallbacks for cloud IPs), `CompositeNewsProvider` (NewsAPI + Yahoo + Google News RSS with deduplication), and `SECEdgarProvider`.

```python
if not name and not has_market_signal:
    meta, bars = await self._fetch_chart_fallback(normalized_ticker, range_str="5d")
```
*Caption: Cloud-resilient Yahoo Finance fallback in `backend/app/data_sources/yfinance_provider.py`.*

**Checkpoint:** `GET /api/company/RELIANCE.NS` returns live profile, price history, financials, and deduplicated news.

---

### Milestone 3: Specialist Agents & LLM Layer
Create the replaceable model layer and four independent specialist agents.

#### Activity 3.1: Build replaceable LLM abstraction with deterministic fallback
Implement `LLMClient`, `OpenAILLMClient` (with exponential backoff retries on `429`/`5xx`/timeouts), and `NoOpLLMClient` in `backend/app/llm/`.

#### Activity 3.2: Implement Financial, Technical, News, and Competitor agents
Build `FinancialAgent` (YoY growth, margins, leverage), `TechnicalAgent` (SMA-20/50/200, RSI-14, MACD, 30d volatility, max drawdown), `NewsAgent` (event classification), and `CompetitorAgent` (peer comparison) in `backend/app/agents/`.

**Checkpoint:** All four agents pass unit tests in `backend/tests/test_agents.py` with Pydantic-validated outputs.

---

### Milestone 4: LangGraph Orchestrator & Evidence Grounding
Connect the specialist agents in parallel and ground every finding in traceable evidence.

#### Activity 4.1: Build parallel LangGraph StateGraph and completeness validation
Define `GraphState` in `backend/app/graph/state.py` with concurrent reducers and wire `plan_and_fetch` → parallel `[financial, news, technical, competitor]` → `validate_completeness` in `backend/app/graph/orchestrator.py`.

#### Activity 4.2: Implement EvidenceAgent normalization and ID linking
Normalize filings, financial facts, calculations, news, and peer data into `EV-*` `EvidenceItem` records in `backend/app/agents/evidence.py`, linking every `INTERPRETATION` back to supporting `FACT`/`CALCULATION` IDs.

**Checkpoint:** `POST /api/research` executes all agents in parallel and `GET /api/research/{run_id}/evidence` returns `ungrounded_findings_count == 0`.

---

### Milestone 5: Contradiction Engine & Bull/Bear/Judge Debate
Surface conflicting evidence and adjudicate opposing investment cases.

#### Activity 5.1: Implement ContradictionAgent conflict detectors
Detect `narrative_vs_metric`, `interpretation_disagreement`, `numerical_conflict`, and `stale_vs_current_data` conflicts in `backend/app/agents/contradiction.py`.

#### Activity 5.2: Implement BullAgent, BearAgent, and JudgeAgent
Run `BullAgent` and `BearAgent` in parallel after contradiction detection, then pass both cases to `JudgeAgent` (`backend/app/agents/judge.py`) to score evidence quality and preserve unresolved uncertainty.

**Checkpoint:** `GET /api/research/{run_id}/contradictions` and `/debate` return grounded conflicts, ranked arguments, and a neutral verdict.

---

### Milestone 6: Risk, Thesis, Confidence & Research Memory
Complete the synthesis pipeline and add run-over-run change tracking.

#### Activity 6.1: Implement RiskAgent, ThesisAgent, and ConfidenceScorer
Extract categorized risks and catalysts (`risk.py`), synthesize the structured thesis (`thesis.py`), and compute the 6-dimension 0–100 score (`confidence.py`).

#### Activity 6.2: Implement ResearchMemoryService and run-over-run diffing
Persist runs in PostgreSQL + in-memory cache (`memory_service.py`) and expose `GET /api/company/{ticker}/history` and `GET /api/research/{run_id}/changes`.

**Checkpoint:** Re-running a ticker reports material metric deltas, verdict shifts, and new risks/evidence.

---

### Milestone 7: Frontend Dashboards (Next.js & Streamlit)
Build both the Next.js research terminal and the Streamlit Cloud application.

#### Activity 7.1: Build Next.js + TypeScript + Recharts research terminal
Implement `frontend/src/app/page.tsx` and modular components (`PriceChart.tsx`, `ConfidencePanel.tsx`, `DebatePanel.tsx`, `ContradictionsPanel.tsx`, `EvidencePanel.tsx`, `ThesisAndChangesPanel.tsx`) in a midnight-navy theme.

#### Activity 7.2: Build Streamlit Cloud entrypoint with Plotly charts
Create `streamlit_app.py`, `.streamlit/config.toml`, and `requirements.txt` so the full LangGraph pipeline runs in-process on Streamlit Community Cloud.

**Checkpoint:** Both `npm run build` (Next.js) and `streamlit run streamlit_app.py` render the full dashboard cleanly.

---

### Milestone 8: Testing, Hardening & Deployment
Verify resilience against real-world failures and deploy the application.

#### Activity 8.1: Add failure-mode hardening tests and offline evaluation suite
Add `backend/tests/test_hardening.py` (timeouts, malformed JSON, API 503s, missing/stale data, unknown tickers) and `scripts/evaluate.py`.

#### Activity 8.2: Containerize with Docker and deploy to Streamlit Cloud
Build `backend/Dockerfile` and `frontend/Dockerfile` via `docker compose up --build -d`, and deploy `streamlit_app.py` to Streamlit Community Cloud.

**Checkpoint:** All 38 `pytest` tests, `ruff`, `evaluate.py`, Docker Compose, and Streamlit Cloud deployments pass.

---

## Exploring the Application

### Home Page
![Home Page]<img width="1968" height="1120" alt="Screenshot 2026-12-11 234322" src="https://github.com/user-attachments/assets/dcbb48c7-514d-40a2-8607-56cceb771406" />

*The Research Desk landing view showing the search bar, period selector, Demo button, and active LLM badge.*

The user sees a clean midnight-navy workspace with a search input, timeframe selector (`1mo`–`1y`), **Run Research** button, **Demo: Reliance** preset, and an indicator showing whether the LLM layer is active.

### Input & Processing State
Users enter any company name (e.g., `Reliance Industries`), stock ticker (e.g., `RELIANCE.NS`, `TCS`, `AAPL`), or natural-language research question. While the LangGraph orchestrator fetches live data and runs specialist agents in parallel, a loading indicator informs the user that the multi-agent investigation is in progress.

### Results Section — Overview & Confidence
![Results Overview]<img width="1178" height="1230" alt="Screenshot 2026-12-11 234430" src="https://github.com/user-attachments/assets/bfffae46-c6b4-48d2-ba1a-55abdbd34943" />

*Company KPI header, Price Trajectory chart, and Research Confidence breakdown for Reliance Industries (`RELIANCE.NS`).*

Once complete, the dashboard displays:
- **Company Header**: Live price, day change %, market cap, **Research Confidence (81.9 / 100)**, and **Judge Verdict (BALANCED)**.
- **Price Trajectory & Confidence Dimensions**: Interactive price chart and 6-dimension confidence breakdown.
- **Tabbed Deep-Dive**: `Overview`, `Financials`, `Technical`, `News`, `Competitors`, and `Risks & Catalysts`.

### Results Section — Debate, Contradictions & Thesis
![Results Debate](screenshots/results_debate.jpg)
*Tabbed overview, Bull vs. Bear debate, and neutral Judge Verdict.*

Below the tabs, the user receives:
- **Bull vs. Bear Debate & Judge Verdict**: Ranked evidence-cited arguments on both sides with a neutral adjudication.
- **Contradictions & Open Questions**: Flagged cross-agent or numerical conflicts with investigation prompts.
- **Evidence Timeline**: Filterable `FACT` and `CALCULATION` records with source links and reliability scores.
- **Final Research Thesis & What Changed**: Structured thesis, hypotheses, disclaimer, and run-over-run comparison.

---

## Results / Outcomes

- **Automated Multi-Agent Pipeline (Objective 1 & 2)**: `POST /api/research` executed end-to-end on live Docker containers for `RELIANCE.NS` (`status=completed`, `20` evidence items, `80.6/100` confidence) and `TCS` → `TCS.NS` (`2667.1 INR`, `92.6/100` confidence) — verified via live API calls.
- **Zero Ungrounded Findings (Objective 3)**: Offline evaluation (`scripts/evaluate.py`) passed `2/2` benchmark cases (`eval-reliance-mixed` at `83.3` confidence with `1` contradiction; `eval-aapl-healthy` at `88.1` confidence) with `ungrounded=0` — verified via `python scripts/evaluate.py`.
- **Contradiction & Debate Verification (Objective 4)**: Automated test suite verified narrative-vs-metric, interpretation, numerical, and stale-data conflict detection plus Bull/Bear/Judge scoring — verified via `pytest` (`38 passed` in `backend/tests/`).
- **Resilience & Low-Friction Setup (Objective 5)**: Hardening tests and live Streamlit Cloud deployment (`research-desk-19.streamlit.app`) confirmed graceful fallback when `yfinance.info`, Redis, or OpenAI keys are unavailable, plus clean Next.js production builds (`tsc --noEmit`, `next lint`, `next build` all exited `0`).

---

## Future Scope

- **Semantic Filing RAG with `pgvector`**: Ingest full 10-K/annual report PDFs into `pgvector` embeddings for deep passage-level retrieval and citation.
- **Additional Market & Indian Filing Providers**: Integrate Alpha Vantage, Twelve Data, and official NSE/BSE corporate announcement feeds for richer fundamental coverage.
- **Interactive Follow-Up Q&A**: Add `POST /api/research/{run_id}/follow-up` so users can ask targeted follow-up questions grounded in the existing evidence pool.
- **Multi-User Authentication & Saved Watchlists**: Add user accounts so analysts can track portfolios and schedule recurring research runs.
- **Automated Regression Benchmarks**: Expand `scripts/eval_dataset.json` with 20+ historical company scenarios and LLM-as-judge quality assertions.

---

## Conclusion

**The Research Desk** demonstrates that multi-agent AI for investment research is most valuable when it prioritizes **traceability and intellectual honesty** over black-box predictions. By combining LangGraph parallel orchestration, Pydantic-validated evidence records, a dedicated Contradiction Engine, and a structured Bull-vs-Bear debate adjudicated by a neutral Judge, the system turns fragmented market data into a transparent, auditable research thesis. Its replaceable model layer and cloud-resilient data fallbacks allow it to run anywhere—from local Docker containers to Streamlit Community Cloud—offering a reusable blueprint for any high-stakes analytical domain where every claim must be backed by verifiable evidence.
