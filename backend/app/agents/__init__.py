"""Specialist research agents."""

from app.agents.competitor import CompetitorAgent
from app.agents.contradiction import ContradictionAgent
from app.agents.evidence import EvidenceAgent
from app.agents.financial import FinancialAgent
from app.agents.news import NewsAgent
from app.agents.technical import TechnicalAgent

__all__ = [
    "CompetitorAgent",
    "ContradictionAgent",
    "EvidenceAgent",
    "FinancialAgent",
    "NewsAgent",
    "TechnicalAgent",
]
