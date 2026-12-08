"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  ExternalLink,
  Loader2,
  Search,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

import { ConfidencePanel } from "@/components/ConfidencePanel";
import { ContradictionsPanel } from "@/components/ContradictionsPanel";
import { DebatePanel } from "@/components/DebatePanel";
import { EvidencePanel } from "@/components/EvidencePanel";
import { PriceChart } from "@/components/PriceChart";
import { ThesisAndChangesPanel } from "@/components/ThesisAndChangesPanel";
import {
  fetchCompanyHistory,
  fetchReadiness,
  fetchResearchChanges,
  startResearch,
} from "@/lib/api";
import type { ReadinessResponse } from "@/types/health";
import type {
  ResearchChangeReport,
  ResearchRunSummary,
  ResearchState,
} from "@/types/research";

type DashboardTab =
  | "overview"
  | "financials"
  | "technical"
  | "news"
  | "competitors"
  | "risks";

const DEMO_QUERY =
  "Analyse Reliance Industries for a long-term research view. Identify the strongest bull and bear arguments, major risks, recent catalysts, contradictions in the available evidence, and explain how confident the research is.";

function formatNum(val: number | null | undefined, suffix = ""): string {
  if (val === null || val === undefined) return "N/A";
  if (Math.abs(val) >= 1e12) return `${(val / 1e12).toFixed(2)}T${suffix}`;
  if (Math.abs(val) >= 1e9) return `${(val / 1e9).toFixed(2)}B${suffix}`;
  if (Math.abs(val) >= 1e6) return `${(val / 1e6).toFixed(2)}M${suffix}`;
  return `${val.toLocaleString(undefined, { maximumFractionDigits: 2 })}${suffix}`;
}

export default function HomePage() {
  const [health, setHealth] = useState<ReadinessResponse | null>(null);
  const [query, setQuery] = useState<string>("RELIANCE.NS");
  const [period, setPeriod] = useState<string>("6mo");
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [running, setRunning] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [research, setResearch] = useState<ResearchState | null>(null);
  const [changes, setChanges] = useState<ResearchChangeReport | null>(null);
  const [history, setHistory] = useState<ResearchRunSummary[]>([]);

  const loadHealth = useCallback(async () => {
    try {
      const res = await fetchReadiness();
      setHealth(res);
    } catch {
      setHealth(null);
    }
  }, []);

  useEffect(() => {
    void loadHealth();
  }, [loadHealth]);

  const runAnalysis = async (targetQuery: string) => {
    const cleaned = targetQuery.trim();
    if (!cleaned) return;
    setRunning(true);
    setError(null);
    try {
      const state = await startResearch(cleaned, period);
      if (state.status === "failed") {
        setResearch(null);
        setChanges(null);
        setHistory([]);
        setError(
          state.errors.length > 0
            ? state.errors.join(" | ")
            : "Could not complete research for the requested company."
        );
        return;
      }
      setResearch(state);
      const [chg, hist] = await Promise.all([
        fetchResearchChanges(state.research_run_id).catch(() => null),
        state.ticker ? fetchCompanyHistory(state.ticker) : Promise.resolve([]),
      ]);
      setChanges(chg);
      setHistory(hist);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Research request failed");
    } finally {
      setRunning(false);
    }
  };

  const market = research?.snapshot?.market_data;
  const profile = research?.snapshot?.profile;
  const fin = research?.financial_result?.metrics;
  const tech = research?.technical_result?.indicators;

  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col gap-6 px-5 py-8">
      {/* Top Bar */}
      <header className="flex flex-col gap-4 border-b border-slate-800 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              THE RESEARCH DESK
            </h1>
            <p className="text-xs text-slate-400">
              Multi-Agent Investment Intelligence &amp; Debate Engine
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium ${
                health
                  ? "bg-emerald-950/70 text-emerald-300 ring-1 ring-emerald-800/60"
                  : "bg-slate-900 text-slate-400 ring-1 ring-slate-700"
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              {health ? `API ${health.status.toUpperCase()}` : "API Offline"}
            </span>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runAnalysis(query);
          }}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company, ticker (e.g., RELIANCE.NS, AAPL), or research question..."
              className="w-full rounded-md border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            aria-label="Price history period"
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
          >
            <option value="1mo">1M</option>
            <option value="3mo">3M</option>
            <option value="6mo">6M</option>
            <option value="1y">1Y</option>
          </select>
          <button
            type="submit"
            disabled={running}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-sky-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-sky-500 disabled:opacity-50"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {running ? "Investigating..." : "Run Research"}
          </button>
          <button
            type="button"
            disabled={running}
            onClick={() => {
              setQuery(DEMO_QUERY);
              void runAnalysis(DEMO_QUERY);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            Demo: Reliance
          </button>
        </form>
      </header>

      {error && (
        <div className="flex items-start gap-2 rounded-md border border-rose-800/70 bg-rose-950/40 p-3.5 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!research ? (
        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
            <h2 className="text-sm font-semibold text-slate-200">
              Evidence-Grounded Research Workflow
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Enter any public ticker (such as <code>RELIANCE.NS</code>, <code>AAPL</code>,{" "}
              <code>MSFT</code>, <code>TCS.NS</code>) or a full research question. Specialist
              LangGraph agents investigate financials, news, technicals, and peers in parallel,
              normalize evidence, surface contradictions, and adjudicate a Bull-vs-Bear debate.
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-200">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              Research &amp; Education Disclaimer
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              The Research Desk is an AI-assisted research and education tool. It does not
              guarantee returns and does not replace professional financial advice or the
              user&apos;s own judgment.
            </p>
          </div>
        </section>
      ) : (
        <>
          {/* Company Header */}
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-800 bg-slate-900/60 p-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-sky-400">
                <span>{research.ticker}</span>
                {profile?.exchange ? <span>· {profile.exchange}</span> : null}
                {profile?.sector ? <span>· {profile.sector}</span> : null}
              </div>
              <h2 className="mt-0.5 text-xl font-semibold text-white">
                {research.company_name || research.ticker}
              </h2>
            </div>

            <div className="flex flex-wrap gap-6 text-right">
              <div>
                <div className="text-[11px] uppercase text-slate-400">Price</div>
                <div className="text-lg font-semibold text-white">
                  {market?.current_price !== null && market?.current_price !== undefined
                    ? `${market.current_price.toLocaleString()} ${market.currency ?? ""}`
                    : "N/A"}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase text-slate-400">Day Change</div>
                <div
                  className={`text-lg font-semibold ${
                    (market?.day_change_percent ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {market?.day_change_percent !== null && market?.day_change_percent !== undefined
                    ? `${market.day_change_percent >= 0 ? "+" : ""}${market.day_change_percent.toFixed(2)}%`
                    : "N/A"}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase text-slate-400">Research Confidence</div>
                <div className="text-lg font-semibold text-sky-300">
                  {research.confidence ? `${research.confidence.total_score.toFixed(1)}/100` : "—"}
                </div>
              </div>
            </div>
          </section>

          {/* Navigation Tabs */}
          <nav className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-3">
            {(
              [
                ["overview", "Overview"],
                ["financials", "Financials"],
                ["technical", "Technical"],
                ["news", "News"],
                ["competitors", "Competitors"],
                ["risks", "Risks & Catalysts"],
              ] as [DashboardTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
                  activeTab === key
                    ? "bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/50"
                    : "bg-slate-900 text-slate-400 hover:text-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Tab Content */}
          {activeTab === "overview" && (
            <section className="grid gap-4 lg:grid-cols-3">
              <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-4 lg:col-span-2">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Price History ({research.period})
                </h3>
                <PriceChart
                  bars={market?.price_history ?? []}
                  currency={market?.currency ?? null}
                />
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Key Snapshot Metrics
                </h3>
                <dl className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Market Cap</dt>
                    <dd className="text-slate-200">{formatNum(market?.market_cap)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Trailing Revenue</dt>
                    <dd className="text-slate-200">{formatNum(fin?.revenue)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Operating Margin</dt>
                    <dd className="text-slate-200">
                      {fin?.operating_margin !== null && fin?.operating_margin !== undefined
                        ? `${(fin.operating_margin * 100).toFixed(2)}%`
                        : "N/A"}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Trailing P/E</dt>
                    <dd className="text-slate-200">
                      {fin?.pe_trailing !== null && fin?.pe_trailing !== undefined
                        ? `${fin.pe_trailing.toFixed(2)}x`
                        : "N/A"}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Technical Regime</dt>
                    <dd className="text-sky-300">{tech?.trend_regime ?? "N/A"}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">RSI (14)</dt>
                    <dd className="text-slate-200">{tech?.rsi_14 ?? "N/A"}</dd>
                  </div>
                </dl>
              </div>
            </section>
          )}

          {activeTab === "financials" && (
            <section className="rounded-lg border border-slate-800 bg-slate-900/50 p-5 text-xs">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Financial Analysis
              </h3>
              <p className="mt-2 text-sm text-slate-200">
                {research.financial_result?.summary ?? "Financial analysis unavailable."}
              </p>
              <p className="mt-1 text-slate-400">{research.financial_result?.health_assessment}</p>
              {research.financial_result?.missing_data.length ? (
                <p className="mt-2 text-amber-300">
                  Missing fields: {research.financial_result.missing_data.join(", ")}
                </p>
              ) : null}
            </section>
          )}

          {activeTab === "technical" && (
            <section className="rounded-lg border border-slate-800 bg-slate-900/50 p-5 text-xs">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Technical Indicators
              </h3>
              <p className="mt-2 text-sm text-slate-200">{research.technical_result?.summary}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  ["SMA 20", tech?.sma_20],
                  ["SMA 50", tech?.sma_50],
                  ["SMA 200", tech?.sma_200],
                  ["RSI 14", tech?.rsi_14],
                  ["30d Vol %", tech?.volatility_30d_annualized],
                  ["Max Drawdown %", tech?.max_drawdown_pct],
                ].map(([label, val]) => (
                  <div
                    key={String(label)}
                    className="rounded border border-slate-800 bg-slate-950/70 p-3"
                  >
                    <div className="text-[11px] text-slate-400">{label}</div>
                    <div className="mt-1 text-sm font-semibold text-slate-200">
                      {val !== null && val !== undefined ? String(val) : "N/A"}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === "news" && (
            <section className="rounded-lg border border-slate-800 bg-slate-900/50 p-5 text-xs">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                News &amp; Sentiment ({research.news_result?.overall_sentiment ?? "N/A"})
              </h3>
              <div className="mt-3 space-y-2.5">
                {(research.news_result?.events ?? []).map((ev) => (
                  <div
                    key={ev.url}
                    className="rounded border border-slate-800 bg-slate-950/70 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <a
                        href={ev.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-sky-300 hover:underline"
                      >
                        {ev.title} <ExternalLink className="h-3 w-3" />
                      </a>
                      <span className="text-[11px] text-slate-400">
                        {ev.source_name} · {ev.event_type} · {ev.direction}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-400">{ev.interpretation}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === "competitors" && (
            <section className="rounded-lg border border-slate-800 bg-slate-900/50 p-5 text-xs">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Competitor Comparison
              </h3>
              <p className="mt-2 text-slate-300">{research.competitor_result?.summary}</p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="py-2 pr-4">Ticker</th>
                      <th className="py-2 pr-4">Name</th>
                      <th className="py-2 pr-4">Market Cap</th>
                      <th className="py-2 pr-4">Op. Margin</th>
                      <th className="py-2 pr-4">P/E</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {(research.competitor_result?.peers ?? []).map((p) => (
                      <tr key={p.ticker}>
                        <td className="py-2 pr-4 font-mono text-sky-300">{p.ticker}</td>
                        <td className="py-2 pr-4 text-slate-200">{p.name}</td>
                        <td className="py-2 pr-4 text-slate-300">{formatNum(p.market_cap)}</td>
                        <td className="py-2 pr-4 text-slate-300">
                          {p.operating_margin !== null
                            ? `${(p.operating_margin * 100).toFixed(2)}%`
                            : "N/A"}
                        </td>
                        <td className="py-2 pr-4 text-slate-300">
                          {p.pe_trailing !== null ? `${p.pe_trailing.toFixed(2)}x` : "N/A"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === "risks" && (
            <section className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                  Risks ({research.risks.length})
                </h3>
                <div className="mt-3 space-y-2.5 text-xs">
                  {research.risks.map((r) => (
                    <div
                      key={r.id}
                      className="rounded border border-slate-800 bg-slate-950/70 p-3"
                    >
                      <div className="font-medium text-slate-200">
                        [{r.severity.toUpperCase()} · {r.category}] {r.title}
                      </div>
                      <p className="mt-1 text-slate-400">{r.description}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  Catalysts ({research.catalysts.length})
                </h3>
                <div className="mt-3 space-y-2.5 text-xs">
                  {research.catalysts.length ? (
                    research.catalysts.map((c) => (
                      <div
                        key={c.id}
                        className="rounded border border-slate-800 bg-slate-950/70 p-3"
                      >
                        <div className="font-medium text-slate-200">
                          [{c.category}] {c.title}
                        </div>
                        <p className="mt-1 text-slate-400">{c.description}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-400">No explicit catalysts extracted.</p>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Core Novelty Sections */}
          <ConfidencePanel confidence={research.confidence} />
          <DebatePanel
            bullArguments={research.bull_arguments}
            bearArguments={research.bear_arguments}
            judgeVerdict={research.judge_verdict}
          />
          <ContradictionsPanel contradictions={research.contradictions} />
          <EvidencePanel evidence={research.evidence} />
          <ThesisAndChangesPanel
            thesis={research.thesis}
            changes={changes}
            history={history}
          />
        </>
      )}
    </main>
  );
}
