import csv
import io
import logging
from datetime import UTC, datetime

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_NSE_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9",
}


def _parse_date_str(raw: str | None) -> datetime | None:
    if not raw or not raw.strip():
        return None
    text = raw.strip()
    for fmt in ("%Y-%m-%d", "%d-%b-%Y", "%d-%m-%Y", "%Y/%m/%d"):
        try:
            return datetime.strptime(text, fmt).replace(tzinfo=UTC)
        except ValueError:
            continue
    try:
        dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
        return dt if dt.tzinfo else dt.replace(tzinfo=UTC)
    except ValueError:
        return None


async def fetch_nse_next_earnings(
    ticker: str,
) -> tuple[datetime | None, str | None, str | None]:
    """Fetch upcoming financial-results date from NSE India Event Calendar for .NS tickers."""
    if not ticker.upper().endswith(".NS"):
        return None, None, None
    symbol = ticker.upper().removesuffix(".NS")
    today = datetime.now(UTC).date()
    cal_url = "https://www.nseindia.com/companies-listing/corporate-filings-event-calendar"
    try:
        async with httpx.AsyncClient(
            timeout=6.0, headers=_NSE_HEADERS, follow_redirects=True
        ) as client:
            await client.get("https://www.nseindia.com")
            resp = await client.get(
                "https://www.nseindia.com/api/event-calendar",
                params={"symbol": symbol},
                headers={"Referer": cal_url},
            )
            if resp.status_code != 200:
                return None, None, None
            events = resp.json()
    except Exception as exc:  # noqa: BLE001
        logger.debug("NSE event-calendar fetch failed for %s: %s", ticker, exc)
        return None, None, None

    if not isinstance(events, list):
        return None, None, None

    upcoming: list[datetime] = []
    for item in events:
        if not isinstance(item, dict):
            continue
        purpose = str(item.get("purpose") or item.get("bm_desc") or "").lower()
        if not any(kw in purpose for kw in ("financial result", "results", "earnings")):
            continue
        dt = _parse_date_str(str(item.get("date") or ""))
        if dt is not None and dt.date() >= today:
            upcoming.append(dt)

    if not upcoming:
        return None, None, None
    return min(upcoming), "NSE India Event Calendar", cal_url


async def fetch_alphavantage_next_earnings(
    ticker: str,
) -> tuple[datetime | None, str | None, str | None]:
    """Fetch upcoming earnings date from Alpha Vantage EARNINGS_CALENDAR if key is configured."""
    settings = get_settings()
    if not settings.alpha_vantage_api_key.strip():
        return None, None, None

    today = datetime.now(UTC).date()
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(
                "https://www.alphavantage.co/query",
                params={
                    "function": "EARNINGS_CALENDAR",
                    "symbol": ticker.upper(),
                    "horizon": "3month",
                    "apikey": settings.alpha_vantage_api_key.strip(),
                },
            )
            if resp.status_code != 200:
                return None, None, None
            text = resp.text
    except Exception as exc:  # noqa: BLE001
        logger.debug("Alpha Vantage earnings fetch failed for %s: %s", ticker, exc)
        return None, None, None

    upcoming: list[datetime] = []
    reader = csv.DictReader(io.StringIO(text))
    for row in reader:
        if str(row.get("symbol") or "").upper() != ticker.upper():
            continue
        dt = _parse_date_str(row.get("reportDate"))
        if dt is not None and dt.date() >= today:
            upcoming.append(dt)

    if not upcoming:
        return None, None, None
    return (
        min(upcoming),
        "Alpha Vantage (EARNINGS_CALENDAR)",
        "https://www.alphavantage.co/documentation/",
    )


async def fetch_next_earnings_fallback(
    ticker: str,
) -> tuple[datetime | None, str | None, str | None]:
    """Try NSE India Event Calendar (.NS) and Alpha Vantage when yfinance has no date."""
    dt, src, url = await fetch_nse_next_earnings(ticker)
    if dt is not None:
        return dt, src, url
    return await fetch_alphavantage_next_earnings(ticker)
