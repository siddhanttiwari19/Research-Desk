from datetime import UTC, datetime

from pydantic import BaseModel

from app.data_sources.earnings_provider import fetch_next_earnings_fallback
from app.llm.base import LLMClient
from app.llm.factory import get_llm_client
from app.schemas.agents import (
    AgentFinding,
    EarningsCalendarResult,
    EarningsSignalItem,
)
from app.schemas.data_layer import CompanyProfile, MarketDataBundle


class _EarningsSynthesis(BaseModel):
    summary: str
    uncertainty_notes: list[str]


class EarningsCalendarAgent:
    """Reports the next known earnings date and its source without fabricating dates."""

    AGENT_NAME = "EarningsCalendarAgent"

    def __init__(self, llm_client: LLMClient | None = None) -> None:
        self.llm_client = llm_client or get_llm_client()

    async def analyze(
        self, profile: CompanyProfile, market_data: MarketDataBundle
    ) -> EarningsCalendarResult:
        raw_dt = market_data.next_earnings_date
        source_name = market_data.earnings_date_source or market_data.source_name
        source_url = market_data.source_url

        ret_ts = datetime.now(UTC).strftime("%Y-%m-%d %H:%M:%SZ")
        signals: list[EarningsSignalItem] = [
            EarningsSignalItem(
                source_name=market_data.earnings_date_source or market_data.source_name,
                earnings_date=(
                    market_data.next_earnings_date.strftime("%Y-%m-%d")
                    if market_data.next_earnings_date
                    else None
                ),
                is_estimated=bool(market_data.next_earnings_date),
                retrieved_at=ret_ts,
                source_url=source_url,
            )
        ]

        if raw_dt is None:
            fb_dt, fb_src, fb_url = await fetch_next_earnings_fallback(profile.ticker)
            if fb_dt is not None:
                raw_dt = fb_dt
                source_name = fb_src or source_name
                source_url = fb_url or source_url
                signals.append(
                    EarningsSignalItem(
                        source_name=source_name,
                        earnings_date=fb_dt.strftime("%Y-%m-%d"),
                        is_estimated=False,
                        retrieved_at=ret_ts,
                        source_url=source_url,
                    )
                )

        if raw_dt is None:
            return EarningsCalendarResult(
                ticker=profile.ticker,
                next_earnings_date=None,
                status="unavailable",
                source_name=source_name,
                source_url=source_url,
                signals_checked=len(signals),
                provider_signals=signals,
                summary=(
                    f"No upcoming earnings date was reported for {profile.name} "
                    f"({profile.ticker}) by {source_name}."
                ),
                findings=[],
                missing_data=["next_earnings_date"],
                uncertainty_notes=[
                    "Upcoming earnings date unavailable from market data provider; "
                    "not estimated or fabricated."
                ],
                llm_used=False,
            )

        dt = raw_dt if raw_dt.tzinfo else raw_dt.replace(tzinfo=UTC)
        date_str = dt.strftime("%Y-%m-%d")

        finding = AgentFinding(
            id="earn-fact-1",
            agent_name=self.AGENT_NAME,
            claim_type="FACT",
            statement=(
                f"Next known earnings date for {profile.name} ({profile.ticker}) "
                f"is {date_str} (source: {source_name})."
            ),
            metric_name="next_earnings_date",
            metric_value=date_str,
            unit="date",
            source_name=source_name,
            source_url=source_url,
            source_date=dt,
            confidence=0.88,
        )

        uncertainty_notes: list[str] = []
        llm_used = False
        summary = ""

        if self.llm_client.is_configured:
            synthesis = await self.llm_client.generate_structured(
                system_prompt=(
                    "You are EarningsCalendarAgent for The Research Desk. Summarize ONLY the "
                    "provided next earnings date and source. Never invent or alter dates."
                ),
                user_prompt=(
                    f"Company: {profile.name} ({profile.ticker})\n"
                    f"Next Earnings Date: {date_str}\n"
                    f"Source: {source_name}"
                ),
                response_model=_EarningsSynthesis,
            )
            if synthesis is not None and date_str in synthesis.summary:
                llm_used = True
                summary = synthesis.summary
                uncertainty_notes.extend(synthesis.uncertainty_notes)

        if not summary:
            summary = finding.statement

        return EarningsCalendarResult(
            ticker=profile.ticker,
            next_earnings_date=dt,
            status="available",
            source_name=source_name,
            source_url=source_url,
            eps_estimate=market_data.financials.eps_forward if market_data.financials else None,
            signals_checked=len(signals),
            provider_signals=signals,
            summary=summary,
            findings=[finding],
            missing_data=[],
            uncertainty_notes=list(dict.fromkeys(uncertainty_notes)),
            llm_used=llm_used,
        )
