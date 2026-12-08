"use client";

import type { ConfidenceBreakdown } from "@/types/research";

interface ConfidencePanelProps {
  confidence: ConfidenceBreakdown | null;
}

export function ConfidencePanel({ confidence }: ConfidencePanelProps) {
  if (!confidence) {
    return (
      <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-5 text-xs text-slate-400">
        Research Confidence Score unavailable.
      </div>
    );
  }

  const scoreColor =
    confidence.total_score >= 75
      ? "text-emerald-400"
      : confidence.total_score >= 50
        ? "text-amber-400"
        : "text-rose-400";

  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900/50 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Research Confidence Breakdown
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-400">{confidence.disclaimer}</p>
        </div>
        <div className={`text-2xl font-semibold ${scoreColor}`}>
          {confidence.total_score.toFixed(1)}
          <span className="text-sm text-slate-400"> / 100</span>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {confidence.dimensions.map((dim) => {
          const pct = Math.min(100, Math.round((dim.score / dim.max_score) * 100));
          return (
            <div
              key={dim.name}
              className="rounded-md border border-slate-800 bg-slate-950/60 p-3"
            >
              <div className="flex items-center justify-between text-xs font-medium text-slate-200">
                <span>{dim.name}</span>
                <span className="text-sky-300">
                  {dim.score} / {dim.max_score}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-sky-400"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-400">{dim.explanation}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-md border border-emerald-900/50 bg-emerald-950/20 p-3">
          <h4 className="text-xs font-semibold text-emerald-300">Strong Evidence Factors</h4>
          <ul className="mt-2 space-y-1 text-xs text-slate-300">
            {confidence.strong_points.length ? (
              confidence.strong_points.map((pt) => <li key={pt}>• {pt}</li>)
            ) : (
              <li className="text-slate-400">None flagged.</li>
            )}
          </ul>
        </div>
        <div className="rounded-md border border-amber-900/50 bg-amber-950/20 p-3">
          <h4 className="text-xs font-semibold text-amber-300">Weaknesses &amp; Gaps</h4>
          <ul className="mt-2 space-y-1 text-xs text-slate-300">
            {confidence.weak_points.length ? (
              confidence.weak_points.map((pt) => <li key={pt}>• {pt}</li>)
            ) : (
              <li className="text-slate-400">No major gaps flagged.</li>
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}
