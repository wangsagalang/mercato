"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatIDR } from "@/lib/format";
import type { PricePoint } from "./price-chart";

export interface ForecastPoint {
  date: string;
  estimate: number;
  lower: number;
  upper: number;
}

interface Row {
  date: string;
  actual?: number;
  estimate?: number;
  lower?: number;
  upper?: number;
  range?: [number, number];
  band?: number;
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
  payload?: Array<{ payload?: Row }>;
  label?: string;
}) {
  if (!active || !payload?.length || !label) return null;
  const row = payload.find((p) => p.payload?.estimate !== undefined)?.payload ?? payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="min-w-[170px] border border-line-strong bg-surface px-3 py-2.5 shadow-panel">
      <p className="text-[11px] uppercase tracking-[0.12em] text-muted">{shortDate(label)}</p>
      {row.actual !== undefined && (
        <p className="tnum mt-1.5 text-[15px] font-semibold">{formatIDR(row.actual)} <span className="text-[11px] font-normal text-muted">aktual</span></p>
      )}
      {row.estimate !== undefined && (
        <>
          <p className="tnum mt-1 text-[15px] font-semibold text-warning">{formatIDR(row.estimate)}</p>
          {row.lower !== undefined && row.upper !== undefined && (
            <p className="tnum mt-1 text-[11.5px] text-muted">
              Rentang {formatIDR(row.lower)} — {formatIDR(row.upper)}
            </p>
          )}
        </>
      )}
    </div>
  );
}

export function ForecastChart({
  history,
  forecast,
  unit,
  height = 320,
}: {
  history: PricePoint[];
  forecast: ForecastPoint[];
  unit: string;
  height?: number;
}) {
  const rows: Row[] = history.map((point) => ({ date: point.date, actual: point.price }));
  const last = history[history.length - 1];
  if (last) {
    rows.push({
      date: last.date,
      actual: last.price,
      estimate: last.price,
      lower: last.price,
      upper: last.price,
      range: [last.price, last.price],
    });
  }
  for (const point of forecast) {
    rows.push({
      date: point.date,
      estimate: point.estimate,
      lower: point.lower,
      upper: point.upper,
      range: [point.lower, point.upper],
    });
  }

  if (!history.length || !forecast.length) {
    return (
      <div className="flex h-[240px] items-center justify-center px-6 text-center text-[12px] leading-relaxed text-muted">
        Data historis belum mencukupi untuk membuat estimasi. Minimal 21 observasi harian.
      </div>
    );
  }

  const allValues = rows.flatMap((row) =>
    [row.actual, row.estimate, row.lower, row.upper].filter(
      (value): value is number => typeof value === "number",
    ),
  );
  const minValue = Math.min(...allValues);
  const maxValue = Math.max(...allValues);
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
      aria-label={`Grafik harga aktual dan estimasi dengan pita 95% per ${unit}.`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart accessibilityLayer data={rows} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-line)" strokeDasharray="2 4" />
          <XAxis
            dataKey="date"
            tickFormatter={shortDate}
            tickLine={false}
            axisLine={{ stroke: "var(--color-line)" }}
            minTickGap={40}
            tickMargin={10}
          />
          <YAxis tickFormatter={axisPrice} tickLine={false} axisLine={false} width={56} domain={domain} />
          <Tooltip content={<TooltipContent />} cursor={{ stroke: "var(--color-primary)", strokeDasharray: "3 3" }} />
          <Area
            type="monotone"
            dataKey="range"
            stroke="none"
            fill="var(--color-highlight)"
            fillOpacity={0.45}
            isAnimationActive={false}
            activeDot={false}
          />
          <Line
            type="monotone"
            dataKey="actual"
            stroke="var(--color-primary)"
            strokeWidth={1.8}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="estimate"
            stroke="var(--color-warning)"
            strokeWidth={1.6}
            strokeDasharray="4 3"
            dot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
      <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] uppercase tracking-[0.1em] text-muted">
        <span className="flex items-center gap-1.5"><span className="h-[2px] w-4 bg-primary" /> Aktual</span>
        <span className="flex items-center gap-1.5"><span className="h-[2px] w-4 border-t border-dashed border-warning" /> Estimasi</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 bg-lime/50" /> Pita 95%</span>
        <span className="normal-case tracking-normal text-muted">per {unit}</span>
      </div>
    </div>
  );
}
