"use client";

import { useId } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatIDR } from "@/lib/format";

export interface PricePoint {
  date: string;
  price: number;
  markets?: number;
}

function shortDate(date: string) {
  const d = new Date(`${date}T00:00:00`);
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(d);
}

function longDate(date: string) {
  const d = new Date(`${date}T00:00:00`);
  return new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
}

function axisPrice(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(".", ",")} jt`;
  if (value >= 10_000) return `${Math.round(value / 1000)} rb`;
  if (value >= 1_000) return `${(value / 1000).toFixed(1).replace(".", ",")} rb`;
  return String(value);
}

function ChartTooltip({
  active,
  payload,
  label,
  unit,
}: {
  active?: boolean;
  payload?: Array<{ value?: number | string; payload?: PricePoint }>;
  label?: string;
  unit: string;
}) {
  if (!active || !payload?.length || !label) return null;
  const point = payload[0]?.payload;
  return (
    <div className="min-w-[168px] border border-line-strong bg-surface px-3 py-2.5 shadow-panel">
      <p className="text-[11px] uppercase tracking-[0.12em] text-muted">{longDate(label)}</p>
      <p className="tnum mt-1.5 text-[18px] font-semibold tracking-tight">
        {formatIDR(Number(payload[0]?.value))}
      </p>
      <div className="mt-1 flex items-center justify-between gap-4 text-[11.5px] text-muted">
        <span>per {unit}</span>
        {point?.markets ? <span>{point.markets} pasar</span> : null}
      </div>
    </div>
  );
}

export function PriceChart({
  data,
  unit,
  height = 300,
  color = "var(--color-primary)",
  ariaLabel,
}: {
  data: PricePoint[];
  unit: string;
  height?: number;
  color?: string;
  ariaLabel?: string;
}) {
  const id = useId().replace(/:/g, "");
  if (!data.length) {
    return (
      <div className="flex h-[240px] items-center justify-center text-[13px] text-muted">
        Belum ada observasi pada periode ini.
      </div>
    );
  }

  const prices = data.map((d) => d.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);

  return (
    <div
      style={{ height }}
      className="w-full min-w-0"
      role="img"
      aria-label={ariaLabel ?? `Grafik harga dalam Rupiah per ${unit}, ${data.length} titik observasi.`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart accessibilityLayer data={data} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`fill-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.16} />
              <stop offset="100%" stopColor={color} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--color-line)" strokeDasharray="2 4" />
          <XAxis
            dataKey="date"
            tickFormatter={shortDate}
            tickLine={false}
            axisLine={{ stroke: "var(--color-line)" }}
            minTickGap={36}
            tickMargin={10}
          />
          <YAxis
            tickFormatter={axisPrice}
            tickLine={false}
            axisLine={false}
            width={56}
            domain={[
              (dataMin: number) => Math.max(0, Math.floor(dataMin - (max - min) * 0.15)),
              (dataMax: number) => Math.ceil(dataMax + (max - min) * 0.15),
            ]}
          />
          <Tooltip
            content={<ChartTooltip unit={unit} />}
            cursor={{ stroke: "var(--color-primary)", strokeWidth: 1, strokeDasharray: "3 3" }}
          />
          <Area
            type="monotone"
            dataKey="price"
            stroke={color}
            strokeWidth={1.8}
            fill={`url(#fill-${id})`}
            activeDot={{ r: 3, fill: color, stroke: "var(--color-surface)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
