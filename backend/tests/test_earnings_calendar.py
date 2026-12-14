import asyncio
from datetime import UTC, datetime, timedelta
from unittest.mock import AsyncMock, MagicMock, patch

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from app.agents.competitor import CompetitorAgent
from app.agents.earnings_calendar import EarningsCalendarAgent
from app.agents.financial import FinancialAgent
from app.agents.news import NewsAgent
from app.agents.technical import TechnicalAgent
from app.api.routes.research import get_research_service
from app.data_sources.earnings_provider import (
    fetch_alphavantage_next_earnings,
    fetch_nse_next_earnings,
)
from app.data_sources.yfinance_provider import YahooFinanceProvider
from app.graph.orchestrator import ResearchOrchestrator
from app.llm.openai_client import NoOpLLMClient
from app.main import app
from app.schemas.data_layer import (
    CompanyDataSnapshot,
    CompanyProfile,
    MarketDataBundle,
    PriceBar,
)
from app.services.research_service import ResearchService


@pytest.mark.asyncio
async def test_earnings_calendar_agent_normal_and_missing() -> None:
    now = datetime.now(UTC)
    profile = CompanyProfile(
        ticker="AAPL",
        name="Apple Inc.",
        source_name="Yahoo Finance (yfinance)",
        retrieved_at=now,
    )
    next_dt = datetime(2027, 1, 29, tzinfo=UTC)
    mkt_ok = MarketDataBundle(
        ticker="AAPL",
        next_earnings_date=next_dt,
        earnings_date_source="Yahoo Finance (yfinance) (calendar)",
        source_name="Yahoo Finance (yfinance)",
        source_url="https://finance.yahoo.com/quote/AAPL",
        retrieved_at=now,
    )

    agent = EarningsCalendarAgent(llm_client=NoOpLLMClient())
    res_ok = await agent.analyze(profile, mkt_ok)
    assert res_ok.status == "available"
    assert res_ok.next_earnings_date == next_dt
    assert res_ok.findings[0].metric_value == "2027-01-29"
    assert "calendar" in res_ok.source_name

    # Missing earnings date (and fallback returns None) -> never fabricates
    mkt_missing = MarketDataBundle(
        ticker="AAPL",
        next_earnings_date=None,
        source_name="Yahoo Finance (yfinance)",
        retrieved_at=now,
    )
    with patch(
        "app.agents.earnings_calendar.fetch_next_earnings_fallback",
        new=AsyncMock(return_value=(None, None, None)),
    ):
        res_missing = await agent.analyze(profile, mkt_missing)
    assert res_missing.status == "unavailable"
    assert res_missing.next_earnings_date is None
    assert "next_earnings_date" in res_missing.missing_data
    assert res_missing.findings == []


def test_yfinance_earnings_dates_dataframe_fallback() -> None:
    past = datetime.now(UTC) - timedelta(days=30)
    future = datetime.now(UTC) + timedelta(days=25)
    df = pd.DataFrame({"EPS Estimate": [1.5, 1.6]}, index=[past, future])
    dt, src = YahooFinanceProvider._extract_next_earnings_date({}, None, df)
    assert dt is not None
    assert dt.date() == future.date()
    assert src == "Yahoo Finance (yfinance) (earnings_dates)"


@pytest.mark.asyncio
async def test_nse_and_alphavantage_earnings_fallbacks() -> None:
    future_date = (datetime.now(UTC) + timedelta(days=15)).strftime("%d-%b-%Y")
    nse_home = MagicMock(status_code=200)
    nse_api = MagicMock(
        status_code=200,
        json=MagicMock(
            return_value=[
                {"purpose": "Board Meeting - Financial Results", "date": future_date},
                {"purpose": "Dividend", "date": future_date},
            ]
        ),
    )
    mock_nse_http = AsyncMock()
    mock_nse_http.__aenter__.return_value = mock_nse_http
    mock_nse_http.get.side_effect = [nse_home, nse_api]

    with patch("app.data_sources.earnings_provider.httpx.AsyncClient", return_value=mock_nse_http):
        dt_nse, src_nse, url_nse = await fetch_nse_next_earnings("TCS.NS")
    assert dt_nse is not None
    assert src_nse == "NSE India Event Calendar"
    assert url_nse is not None

    av_date = (datetime.now(UTC) + timedelta(days=20)).strftime("%Y-%m-%d")
    av_resp = MagicMock(
        status_code=200,
        text=f"symbol,name,reportDate,fiscalDateEnding,estimate,currency\nAAPL,Apple,{av_date},2026-12-31,2.1,USD\n",
    )
    mock_av_http = AsyncMock()
    mock_av_http.__aenter__.return_value = mock_av_http
    mock_av_http.get.return_value = av_resp

    mock_settings = MagicMock(alpha_vantage_api_key="demo-key")
    with (
        patch("app.data_sources.earnings_provider.get_settings", return_value=mock_settings),
        patch("app.data_sources.earnings_provider.httpx.AsyncClient", return_value=mock_av_http),
    ):
        dt_av, src_av, _ = await fetch_alphavantage_next_earnings("AAPL")
    assert dt_av is not None
    assert dt_av.strftime("%Y-%m-%d") == av_date
    assert src_av == "Alpha Vantage (EARNINGS_CALENDAR)"


def test_yfinance_extract_next_earnings_date_handles_malformed_inputs() -> None:
    # Malformed string, NaN, negative epoch -> returns (None, None)
    dt, src = YahooFinanceProvider._extract_next_earnings_date(
        {"earningsTimestamp": float("nan"), "earningsTimestampStart": -100},
        {"Earnings Date": ["not-a-valid-date"]},
    )
    assert dt is None
    assert src is None

    # Valid DataFrame calendar
    df = pd.DataFrame({"Earnings Date": [datetime(2027, 2, 5, tzinfo=UTC)]})
    dt2, src2 = YahooFinanceProvider._extract_next_earnings_date({}, df)
    assert dt2 == datetime(2027, 2, 5, tzinfo=UTC)
    assert src2 == "Yahoo Finance (yfinance) (calendar)"


@pytest.mark.asyncio
async def test_orchestrator_runs_earnings_calendar_concurrently() -> None:
    now = datetime.now(UTC)
    bars = [
        PriceBar(
            date=datetime(2026, 1, 1, tzinfo=UTC) + timedelta(days=i),
            open=100.0 + i,
            high=101.0 + i,
            low=99.0 + i,
            close=100.5 + i,
            volume=1_000_000.0,
        )
        for i in range(30)
    ]
    snapshot = CompanyDataSnapshot(
        query="AAPL",
        profile=CompanyProfile(
            ticker="AAPL",
            name="Apple Inc.",
            source_name="Yahoo Finance (yfinance)",
            retrieved_at=now,
        ),
        market_data=MarketDataBundle(
            ticker="AAPL",
            current_price=225.0,
            next_earnings_date=datetime(2027, 1, 29, tzinfo=UTC),
            earnings_date_source="Yahoo Finance (yfinance) (calendar)",
            price_history=bars,
            source_name="Yahoo Finance (yfinance)",
            retrieved_at=now,
        ),
        retrieved_at=now,
    )
    dl = AsyncMock()
    dl.get_company_snapshot.return_value = snapshot
    comp_lookup = AsyncMock()
    comp_lookup.get_company_profile.return_value = None

    orch = ResearchOrchestrator(
        data_layer=dl,
        financial_agent=FinancialAgent(llm_client=NoOpLLMClient()),
        news_agent=NewsAgent(llm_client=NoOpLLMClient()),
        technical_agent=TechnicalAgent(llm_client=NoOpLLMClient()),
        competitor_agent=CompetitorAgent(
            lookup_provider=comp_lookup,
            market_provider=AsyncMock(),
            llm_client=NoOpLLMClient(),
        ),
        earnings_calendar_agent=EarningsCalendarAgent(llm_client=NoOpLLMClient()),
    )

    s1, s2 = await asyncio.gather(orch.run("AAPL"), orch.run("AAPL"))
    for st in (s1, s2):
        assert st.status == "completed"
        assert st.earnings_result is not None
        assert st.earnings_result.status == "available"
        assert any(ev.id.startswith("EV-EARN-") for ev in st.evidence)
        assert st.agent_statuses["earnings_calendar"].status == "completed"


def test_research_api_exposes_earnings_calendar_result() -> None:
    now = datetime.now(UTC)
    snapshot = CompanyDataSnapshot(
        query="AAPL",
        profile=CompanyProfile(
            ticker="AAPL",
            name="Apple Inc.",
            source_name="Yahoo Finance (yfinance)",
            retrieved_at=now,
        ),
        market_data=MarketDataBundle(
            ticker="AAPL",
            current_price=225.0,
            next_earnings_date=datetime(2027, 1, 29, tzinfo=UTC),
            earnings_date_source="Yahoo Finance (yfinance) (calendar)",
            source_name="Yahoo Finance (yfinance)",
            retrieved_at=now,
        ),
        retrieved_at=now,
    )
    dl = AsyncMock()
    dl.get_company_snapshot.return_value = snapshot
    comp_lookup = AsyncMock()
    comp_lookup.get_company_profile.return_value = None

    orch = ResearchOrchestrator(
        data_layer=dl,
        financial_agent=FinancialAgent(llm_client=NoOpLLMClient()),
        news_agent=NewsAgent(llm_client=NoOpLLMClient()),
        technical_agent=TechnicalAgent(llm_client=NoOpLLMClient()),
        competitor_agent=CompetitorAgent(
            lookup_provider=comp_lookup,
            market_provider=AsyncMock(),
            llm_client=NoOpLLMClient(),
        ),
        earnings_calendar_agent=EarningsCalendarAgent(llm_client=NoOpLLMClient()),
    )
    service = ResearchService(orchestrator=orch)
    app.dependency_overrides[get_research_service] = lambda: service
    try:
        with TestClient(app) as client:
            resp = client.post("/api/research", json={"query": "AAPL"})
            assert resp.status_code == 200
            data = resp.json()
            assert data["earnings_result"]["status"] == "available"
            assert "2027-01-29" in data["earnings_result"]["next_earnings_date"]
    finally:
        app.dependency_overrides.clear()
