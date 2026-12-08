from datetime import UTC, datetime
from unittest.mock import AsyncMock

import pytest

from app.data_sources.news_provider import _deduplicate_articles
from app.schemas.data_layer import (
    CompanyProfile,
    CompanySearchResult,
    FilingItem,
    FinancialStatementSnapshot,
    MarketDataBundle,
    NewsArticleItem,
)
from app.services.data_layer import CompanyNotFoundError, DataLayerService


def _sample_profile(ticker: str = "RELIANCE.NS") -> CompanyProfile:
    return CompanyProfile(
        ticker=ticker,
        name="Reliance Industries Limited",
        exchange="NSI",
        sector="Energy",
        industry="Oil & Gas Refining & Marketing",
        currency="INR",
        country="India",
        market_cap=17_000_000_000_000.0,
        source_name="Yahoo Finance (yfinance)",
        source_url=f"https://finance.yahoo.com/quote/{ticker}",
        retrieved_at=datetime.now(UTC),
    )


def _sample_market(ticker: str = "RELIANCE.NS") -> MarketDataBundle:
    return MarketDataBundle(
        ticker=ticker,
        current_price=1300.0,
        previous_close=1290.0,
        day_change_percent=0.7752,
        market_cap=17_000_000_000_000.0,
        currency="INR",
        financials=FinancialStatementSnapshot(
            period="TTM / Latest Quote",
            revenue=9_000_000_000_000.0,
            net_income=700_000_000_000.0,
            free_cash_flow=None,
            currency="INR",
        ),
        missing_fields=["free_cash_flow", "price_history"],
        source_name="Yahoo Finance (yfinance)",
        source_url=f"https://finance.yahoo.com/quote/{ticker}",
        retrieved_at=datetime.now(UTC),
    )


@pytest.mark.asyncio
async def test_data_layer_resolves_company_name_via_search() -> None:
    lookup = AsyncMock()
    lookup.get_company_profile.return_value = _sample_profile("RELIANCE.NS")
    lookup.search_companies.return_value = [
        CompanySearchResult(
            ticker="RELIANCE.NS",
            name="Reliance Industries Limited",
            exchange="NSI",
            source_name="Yahoo Finance (yfinance)",
        )
    ]
    market = AsyncMock()
    market.get_market_data.return_value = _sample_market("RELIANCE.NS")
    news = AsyncMock()
    news.get_news.return_value = [
        NewsArticleItem(
            title="Reliance expands renewable capacity",
            url="https://example.com/news/1",
            source_name="Reuters",
            published_at=datetime.now(UTC),
            provider="Google News RSS",
            retrieved_at=datetime.now(UTC),
        )
    ]
    filings = AsyncMock()
    filings.get_recent_filings.return_value = []

    cache = AsyncMock()
    cache.get_json.return_value = None

    service = DataLayerService(
        lookup_provider=lookup,
        market_provider=market,
        news_provider=news,
        filings_provider=filings,
        cache=cache,
    )
    snapshot = await service.get_company_snapshot("Reliance Industries")

    assert snapshot.profile.ticker == "RELIANCE.NS"
    assert snapshot.market_data.current_price == 1300.0
    assert "free_cash_flow" in snapshot.market_data.missing_fields
    assert len(snapshot.news) == 1
    assert any("Missing market/financial fields" in w for w in snapshot.warnings)


@pytest.mark.asyncio
async def test_data_layer_raises_when_company_unknown() -> None:
    lookup = AsyncMock()
    lookup.get_company_profile.return_value = None
    lookup.search_companies.return_value = []
    cache = AsyncMock()
    cache.get_json.return_value = None

    service = DataLayerService(lookup_provider=lookup, cache=cache)
    with pytest.raises(CompanyNotFoundError):
        await service.get_company_snapshot("NONEXISTENT_TICKER_XYZ")


def test_news_deduplication_by_url_and_title() -> None:
    now = datetime.now(UTC)
    articles = [
        NewsArticleItem(
            title="Apple reports quarterly earnings",
            url="https://example.com/1",
            source_name="Reuters",
            provider="NewsAPI",
            retrieved_at=now,
        ),
        NewsArticleItem(
            title="Apple reports quarterly earnings",
            url="https://example.com/2",
            source_name="Yahoo Finance",
            provider="Yahoo Finance",
            retrieved_at=now,
        ),
        NewsArticleItem(
            title="Different headline same URL",
            url="https://example.com/1",
            source_name="Reuters",
            provider="Google News RSS",
            retrieved_at=now,
        ),
        NewsArticleItem(
            title="Apple launches new chip",
            url="https://example.com/3",
            source_name="Bloomberg",
            provider="NewsAPI",
            retrieved_at=now,
        ),
    ]
    deduped = _deduplicate_articles(articles, limit=10)
    assert len(deduped) == 2
    assert [a.url for a in deduped] == ["https://example.com/1", "https://example.com/3"]


def test_filing_item_schema_validation() -> None:
    filing = FilingItem(
        form_type="10-K",
        filing_date="2025-11-01",
        accession_number="0000320193-25-000100",
        document_url="https://www.sec.gov/Archives/edgar/data/320193/000032019325000100/aapl.htm",
        source_name="SEC EDGAR",
        retrieved_at=datetime.now(UTC),
    )
    assert filing.form_type == "10-K"
