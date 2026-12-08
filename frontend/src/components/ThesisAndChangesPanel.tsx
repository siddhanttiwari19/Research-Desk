"use client";

import { History, ShieldAlert } from "lucide-react";

import type {
  ResearchChangeReport,
  ResearchRunSummary,
  ResearchThesis,
} from "@/types/research";

interface ThesisAndChangesPanelProps {
  thesis: ResearchThesis | null;
  changes: ResearchChangeReport | null;
  history: ResearchRunSummary[];
}

export function ThesisAndChangesPanel({
  thesis,
  changes,
  history,
}: ThesisAndChangesPanelProps) {
  return (
    <div className="space-y-6">
      {thesis && (
        <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              Final Research Thesis ({thesis.research_horizon.replaceAll("_", " ")})
            </h3>
            <span className="text-[11px] text-slate-400">
              {thesis.key_evidence_ids.length} key evidence citations
            </span>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-200">
            {thesis.executive_summary}
          </p>

          <div className="mt-4 rounded-md border border-sky-900/60 bg-sky-950/20 p-3.5 text-sm font-medium text-sky-100">
            {thesis.thesis_statement}
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-md border border-slate-800 bg-slate-950/60 p-3">
              <h4 className="text-xs font-semibold text-emerald-300">Key Facts &amp; Calculations</h4>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                {[...thesis.fact_highlights, ...thesis.calculation_highlights]
                  .slice(0, 6)
                  .map((line) => (
                    <li key={line}>• {line}</li>
                  ))}
              </ul>
            </div>
            <div className="rounded-md border border-slate-800 bg-slate-950/60 p-3">
              <h4 className="text-xs font-semibold text-amber-300">
                Hypotheses &amp; Open Questions
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                {thesis.hypotheses.map((h) => (
                  <li key={h.id}>
                    • <span className="font-mono text-[11px] text-sky-300">[{h.verdict}]</span>{" "}
                    {h.statement}
                  </li>
                ))}
                {thesis.open_questions.slice(0, 3).map((q) => (
                  <li key={q} className="text-amber-200/90">
                    ? {q}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-md border border-slate-800 bg-slate-950/80 p-3 text-[11px] text-slate-400">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>{thesis.disclaimer}</span>
          </div>
        </section>
      )}

      <section className="rounded-lg border border-slate-800 bg-slate-900/50 p-5">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-200">
          <History className="h-4 w-4 text-sky-400" />
          What Changed Since Last Run?
        </h3>

        {!changes ? (
          <p className="mt-2 text-xs text-slate-400">Change tracking unavailable.</p>
        ) : !changes.has_previous_run ? (
          <p className="mt-2 text-xs text-slate-400">{changes.summary}</p>
        ) : (
          <div className="mt-3 space-y-3">
            <p className="text-xs text-slate-200">{changes.summary}</p>
            {changes.metric_deltas.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {changes.metric_deltas.map((d) => (
                  <div
                    key={d.metric_name}
                    className="rounded border border-slate-800 bg-slate-950/70 p-2.5 text-xs"
                  >
                    <div className="text-[11px] text-slate-400">{d.metric_name}</div>
                    <div className="mt-1 font-medium text-slate-200">
                      {d.current_value?.toLocaleString()} {d.unit ?? ""}
                    </div>
                    <div
                      className={`text-[11px] ${
                        (d.delta ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {(d.delta ?? 0) >= 0 ? "+" : ""}
                      {d.delta} {d.delta_pct !== null ? `(${d.delta_pct}%)` : ""}
                      {d.material ? " · Material" : ""}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {history.length > 0 && (
          <div className="mt-4 border-t border-slate-800 pt-3">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Recorded Runs for {history[0].ticker} ({history.length})
            </h4>
            <div className="mt-2 space-y-1 text-xs text-slate-400">
              {history.slice(0, 5).map((item) => (
                <div key={item.research_run_id} className="flex justify-between">
                  <span>
                    {item.created_at.slice(0, 19).replace("T", " ")}Z · {item.status}
                  </span>
                  <span>
                    Confidence:{" "}
                    {item.confidence_score !== null ? `${item.confidence_score}/100` : "—"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
