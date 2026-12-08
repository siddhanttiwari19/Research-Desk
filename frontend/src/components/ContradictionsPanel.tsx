"use client";

import { AlertTriangle } from "lucide-react";

import type { Contradiction } from "@/types/research";

interface ContradictionsPanelProps {
  contradictions: Contradiction[];
}

export function ContradictionsPanel({ contradictions }: ContradictionsPanelProps) {
  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900/50 p-5">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
          <AlertTriangle className="h-4 w-4" />
          Contradictions &amp; Open Questions ({contradictions.length})
        </h3>
      </div>

      {contradictions.length === 0 ? (
        <p className="mt-3 text-xs text-slate-400">
          No material cross-source or cross-agent contradictions detected in this run.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {contradictions.map((c) => (
            <div
              key={c.id}
              className="rounded-md border border-amber-900/50 bg-slate-950/70 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-amber-200">{c.title}</span>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                    {c.contradiction_type.replaceAll("_", " ")}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-medium ${
                      c.severity === "high"
                        ? "bg-rose-950 text-rose-300"
                        : "bg-amber-950 text-amber-300"
                    }`}
                  >
                    {c.severity} · {c.status}
                  </span>
                </div>
              </div>
              <div className="mt-2 grid gap-2 text-xs md:grid-cols-2">
                <div className="rounded border border-slate-800 bg-slate-900/50 p-2.5">
                  <span className="font-semibold text-sky-300">{c.agent_a}:</span>{" "}
                  <span className="text-slate-300">{c.claim_a}</span>
                </div>
                <div className="rounded border border-slate-800 bg-slate-900/50 p-2.5">
                  <span className="font-semibold text-sky-300">{c.agent_b}:</span>{" "}
                  <span className="text-slate-300">{c.claim_b}</span>
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-300">{c.explanation}</p>
              <p className="mt-1 text-xs text-sky-300/90">
                Open Question: {c.investigation_question}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
