"use client";

import { Scale, TrendingDown, TrendingUp } from "lucide-react";

import type { DebateArgument, JudgeVerdict } from "@/types/research";

interface DebatePanelProps {
  bullArguments: DebateArgument[];
  bearArguments: DebateArgument[];
  judgeVerdict: JudgeVerdict | null;
}

export function DebatePanel({
  bullArguments,
  bearArguments,
  judgeVerdict,
}: DebatePanelProps) {
  return (
    <section className="space-y-4">
      {judgeVerdict && (
        <div className="rounded-lg border border-sky-800/60 bg-slate-900/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
              <Scale className="h-4 w-4" />
              Judge Agent Verdict — {judgeVerdict.stronger_side.toUpperCase()}
            </span>
            <span className="text-xs text-slate-300">
              Bull Score: <strong>{judgeVerdict.bull_evidence_score.toFixed(2)}</strong> · Bear
              Score: <strong>{judgeVerdict.bear_evidence_score.toFixed(2)}</strong>
            </span>
          </div>
          <p className="mt-2 text-sm text-slate-200">{judgeVerdict.summary}</p>
          <p className="mt-1.5 text-xs text-amber-300/90">{judgeVerdict.uncertainty_preserved}</p>
          {judgeVerdict.unsupported_or_weak_claims.length > 0 && (
            <p className="mt-1.5 text-xs text-rose-300">
              Weak/Uncited Claims: {judgeVerdict.unsupported_or_weak_claims.join(" | ")}
            </p>
          )}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-emerald-900/60 bg-slate-900/50 p-4">
          <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <TrendingUp className="h-4 w-4" />
            Bull Case ({bullArguments.length})
          </h3>
          <div className="mt-3 space-y-3">
            {bullArguments.map((arg) => (
              <article
                key={arg.id}
                className="rounded-md border border-slate-800 bg-slate-950/70 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-emerald-300">
                    #{arg.rank} {arg.title}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Strength {(arg.strength * 100).toFixed(0)}%
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-300">{arg.claim}</p>
                {arg.assumptions.length > 0 && (
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Assumptions: {arg.assumptions.join(" ")}
                  </p>
                )}
                {arg.evidence_ids.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {arg.evidence_ids.map((eid) => (
                      <span
                        key={eid}
                        className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-sky-300"
                      >
                        {eid}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-rose-900/60 bg-slate-900/50 p-4">
          <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-400">
            <TrendingDown className="h-4 w-4" />
            Bear Case ({bearArguments.length})
          </h3>
          <div className="mt-3 space-y-3">
            {bearArguments.map((arg) => (
              <article
                key={arg.id}
                className="rounded-md border border-slate-800 bg-slate-950/70 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-rose-300">
                    #{arg.rank} {arg.title}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {arg.risk_nature ? `${arg.risk_nature} · ` : ""}
                    Strength {(arg.strength * 100).toFixed(0)}%
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-300">{arg.claim}</p>
                {arg.downside_mechanism && (
                  <p className="mt-1.5 text-[11px] text-amber-300/90">
                    Mechanism: {arg.downside_mechanism}
                  </p>
                )}
                {arg.evidence_ids.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {arg.evidence_ids.map((eid) => (
                      <span
                        key={eid}
                        className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-sky-300"
                      >
                        {eid}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
