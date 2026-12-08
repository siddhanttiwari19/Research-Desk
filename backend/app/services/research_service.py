import asyncio
import logging
from datetime import UTC, datetime
from uuid import uuid4

from app.graph.orchestrator import ResearchOrchestrator
from app.schemas.research import (
    ResearchRequest,
    ResearchState,
    ResearchStatusResponse,
)

logger = logging.getLogger(__name__)


class ResearchService:
    """Manages execution and retrieval of multi-agent research runs."""

    def __init__(self, orchestrator: ResearchOrchestrator | None = None) -> None:
        self.orchestrator = orchestrator or ResearchOrchestrator()
        self._runs: dict[str, ResearchState] = {}
        self._tasks: dict[str, asyncio.Task[None]] = {}

    async def start_research(self, request: ResearchRequest) -> ResearchState:
        run_id = str(uuid4())
        if not request.async_mode:
            state = await self.orchestrator.run(
                user_query=request.query,
                ticker=request.ticker,
                period=request.period,
                run_id=run_id,
            )
            self._runs[run_id] = state
            return state

        initial = ResearchState(
            research_run_id=run_id,
            user_query=request.query,
            ticker=request.ticker,
            period=request.period,
            status="running",
            created_at=datetime.now(UTC),
        )
        self._runs[run_id] = initial

        async def _run_bg() -> None:
            try:
                final_state = await self.orchestrator.run(
                    user_query=request.query,
                    ticker=request.ticker,
                    period=request.period,
                    run_id=run_id,
                )
                self._runs[run_id] = final_state
            except Exception as exc:  # noqa: BLE001
                logger.exception("Background research run %s failed", run_id)
                self._runs[run_id] = initial.model_copy(
                    update={
                        "status": "failed",
                        "errors": [str(exc)],
                        "completed_at": datetime.now(UTC),
                    }
                )
            finally:
                self._tasks.pop(run_id, None)

        self._tasks[run_id] = asyncio.create_task(_run_bg())
        return initial

    def get_run(self, run_id: str) -> ResearchState | None:
        return self._runs.get(run_id)

    def get_run_status(self, run_id: str) -> ResearchStatusResponse | None:
        state = self._runs.get(run_id)
        if state is None:
            return None
        return ResearchStatusResponse(
            research_run_id=state.research_run_id,
            status=state.status,
            company_name=state.company_name,
            ticker=state.ticker,
            agent_statuses=state.agent_statuses,
            completeness=state.completeness,
            errors=state.errors,
            created_at=state.created_at,
            completed_at=state.completed_at,
        )


_default_research_service: ResearchService | None = None


def get_research_service() -> ResearchService:
    """Return singleton ResearchService for FastAPI dependency injection."""
    global _default_research_service
    if _default_research_service is None:
        _default_research_service = ResearchService()
    return _default_research_service
