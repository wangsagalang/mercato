"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatIDR } from "@/lib/format";

export interface MarketSeries {
  key: string;
  name: string;
  color: string;
}

function shortDate(date: string) {
  const d = new Date(`${date}T00:00:00`);
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(d);
}

function axisPrice(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)} jt`;
  if (value >= 10_000) return `${Math.round(value / 1000)} rb`;
  return String(value);
}

function TooltipContent({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ dataKey?: string | number; value?: number; color?: string }>;
  label?: string;
}) {
  if (!active || !payload?.length || !label) return null;
  const sorted = [...payload].sort((a, b) => Number(b.value) - Number(a.value));
  return (
    <div className="min-w-[190px] border border-line-strong bg-surface px-3 py-2.5 shadow-panel">
      <p className="mb-2 text-[11px] uppercase tracking-[0.12em] text-muted">{shortDate(label)}</p>
      <div className="space-y-1">
        {sorted.slice(0, 8).map((entry) => (
          <div key={String(entry.dataKey)} className="flex items-center justify-between gap-4 text-[11px]">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: entry.color }} />
              {entry.dataKey}
            </span>
            <span className="tnum font-medium">{formatIDR(Number(entry.value))}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MarketLineChart({
  data,
  series,
  unit,
  height = 300,
}: {
  data: Array<Record<string, string | number>>;
  series: MarketSeries[];
  unit: string;
  height?: number;
}) {
  const values = data.flatMap((row) =>
    series
      .map((item) => Number(row[item.key]))
      .filter((value) => Number.isFinite(value) && value > 0),
  );
  const minValue = values.length ? Math.min(...values) : 0;
  const maxValue = values.length ? Math.max(...values) : 100;
  const padding = Math.max(1, (maxValue - minValue) * 0.12);
  const domain: [number, number] = [
    Math.max(0, Math.floor(minValue - padding)),
    Math.ceil(maxValue + padding),
  ];

  return (
    <div
      style={{ height }}
      className="w-full"
      role="img"
      aria-label={`Grafik perbandingan harga ${unit} pada ${series.length} pasar.`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart accessibilityLayer data={data} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-line)" strokeDasharray="2 4" />
          <XAxis
            dataKey="date"
            tickFormatter={shortDate}
            tickLine={false}
            axisLine={{ stroke: "var(--color-line)" }}
            minTickGap={36}
            tickMargin={10}
          />
          <YAxis tickFormatter={axisPrice} tickLine={false} axisLine={false} width={56} domain={domain} />
          <Tooltip content={<TooltipContent />} />
          {series.map((item) => (
            <Line
              key={item.key}
              type="monotone"
              dataKey={item.key}
              stroke={item.color}
              strokeWidth={1.5}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
      <p className="mt-2 text-right text-[11px] uppercase tracking-[0.1em] text-muted">per {unit}</p>
    </div>
  );
}
