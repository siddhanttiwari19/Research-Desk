"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  Server,
  ShieldAlert,
} from "lucide-react";

import { fetchReadiness, getApiBaseUrl } from "@/lib/api";
import type { ReadinessResponse } from "@/types/health";

export default function HomePage() {
  const [health, setHealth] = useState<ReadinessResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchReadiness();
      setHealth(payload);
    } catch (err) {
      setHealth(null);
      setError(err instanceof Error ? err.message : "Unable to reach backend API");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHealth();
  }, [loadHealth]);

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-6 py-10">
      <header className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
            Phase 0 · Project Foundation
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">
            THE RESEARCH DESK
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Multi-Agent Investment Intelligence &amp; Debate Engine
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadHealth()}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded-md border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Health
        </button>
      </header>

      <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
              System Readiness
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              API Endpoint: <code className="text-slate-300">{getApiBaseUrl()}/api/health</code>
            </p>
          </div>
          {health ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                health.status === "ok"
                  ? "bg-emerald-950/80 text-emerald-300 ring-1 ring-emerald-700/60"
                  : "bg-amber-950/80 text-amber-300 ring-1 ring-amber-700/60"
              }`}
            >
              {health.status === "ok" ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              {health.status === "ok" ? "All Services Connected" : "Degraded (Check Dependencies)"}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-950/80 px-3 py-1 text-xs font-medium text-rose-300 ring-1 ring-rose-700/60">
              <AlertTriangle className="h-3.5 w-3.5" />
              {loading ? "Checking..." : "Backend Offline"}
            </span>
          )}
        </div>

        {error && (
          <div className="mt-4 rounded-md border border-rose-800/70 bg-rose-950/40 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-md border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-medium text-slate-200">
                <Server className="h-4 w-4 text-sky-400" />
                FastAPI Backend
              </span>
              <span className="text-xs text-slate-400">
                {health ? `v${health.version}` : "—"}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {health
                ? `Connected (${health.environment})`
                : loading
                  ? "Connecting to FastAPI..."
                  : "Start backend with uvicorn app.main:app"}
            </p>
          </div>

          <div className="rounded-md border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-medium text-slate-200">
                <Database className="h-4 w-4 text-sky-400" />
                PostgreSQL + pgvector
              </span>
              <span
                className={`text-xs font-medium ${
                  health?.services.database.status === "ok"
                    ? "text-emerald-400"
                    : "text-amber-400"
                }`}
              >
                {health?.services.database.status ?? "unknown"}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {health?.services.database.detail ?? "Awaiting backend health response"}
            </p>
          </div>

          <div className="rounded-md border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-medium text-slate-200">
                <Database className="h-4 w-4 text-sky-400" />
                Redis Cache
              </span>
              <span
                className={`text-xs font-medium ${
                  health?.services.redis.status === "ok"
                    ? "text-emerald-400"
                    : "text-amber-400"
                }`}
              >
                {health?.services.redis.status ?? "unknown"}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {health?.services.redis.detail ?? "Awaiting backend health response"}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
          <h3 className="text-sm font-semibold text-slate-200">Core Research Architecture</h3>
          <ul className="mt-3 space-y-2 text-xs text-slate-400">
            <li>• Evidence Grounding with Fact / Calculation / Interpretation / Thesis labels</li>
            <li>• Contradiction Detection across Financial, News, Technical &amp; Peer agents</li>
            <li>• Structured Bull vs Bear Debate adjudicated by a neutral Judge Agent</li>
            <li>• Transparent 0–100 Research Confidence Score &amp; Run-over-Run Change Tracking</li>
          </ul>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-200">
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            Research &amp; Education Disclaimer
          </h3>
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            The Research Desk is an AI-assisted research and education tool. It does not guarantee
            returns and does not replace professional financial advice or the user&apos;s own
            judgment.
          </p>
        </div>
      </section>
    </main>
  );
}
