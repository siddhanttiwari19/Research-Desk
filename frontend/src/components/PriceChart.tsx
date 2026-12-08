"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { PriceBar } from "@/types/research";

interface PriceChartProps {
  bars: PriceBar[];
  currency: string | null;
}

export function PriceChart({ bars, currency }: PriceChartProps) {
  if (!bars.length) {
    return (
      <div className="flex h-64 items-center justify-center rounded-md border border-slate-800 bg-slate-950/60 text-xs text-slate-400">
        No price history available for charting.
      </div>
    );
  }

  const data = bars.map((bar) => ({
    date: bar.date.slice(0, 10),
    close: Number(bar.close.toFixed(2)),
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis
            dataKey="date"
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            minTickGap={28}
          />
          <YAxis
            domain={["auto", "auto"]}
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            width={62}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0f172a",
              borderColor: "#334155",
              fontSize: "12px",
              color: "#e2e8f0",
            }}
            formatter={(value) => [
              `${Number(value ?? 0).toLocaleString()} ${currency ?? ""}`.trim(),
              "Close",
            ]}
          />
          <Area
            type="monotone"
            dataKey="close"
            stroke="#38bdf8"
            strokeWidth={2}
            fill="url(#priceFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
