"use client";

import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatIDR } from "@/lib/format";

export interface ComparisonDatum {
  name: string;
  region: string;
  price: number;
}

function axisPrice(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)} jt`;
  if (value >= 10_000) return `${Math.round(value / 1000)} rb`;
  return String(value);
}

function TooltipContent({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: ComparisonDatum }>;
}) {
  if (!active || !payload?.length) return null;
  const datum = payload[0]?.payload;
  if (!datum) return null;
  return (
    <div className="border border-line-strong bg-surface px-3 py-2 shadow-panel">
      <p className="text-[11px] font-semibold">{datum.name}</p>
      <p className="text-[11px] uppercase tracking-[0.1em] text-muted">{datum.region}</p>
      <p className="tnum mt-1 text-[15px] font-semibold">{formatIDR(datum.price)}</p>
    </div>
  );
}

export function ComparisonBarChart({
  data,
  median,
  unit,
}: {
  data: ComparisonDatum[];
  median: number;
  unit: string;
}) {
  const height = Math.max(240, data.length * 34 + 24);
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart accessibilityLayer data={data} layout="vertical" margin={{ top: 4, right: 56, left: 0, bottom: 4 }} barCategoryGap={6}>
          <XAxis
            type="number"
            tickFormatter={axisPrice}
            tickLine={false}
            axisLine={false}
            height={20}
            tick={{ fontSize: 10 }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={168}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 10.5 }}
          />
          <Tooltip content={<TooltipContent />} cursor={{ fill: "rgba(194,65,12,0.06)" }} />
          <ReferenceLine x={median} stroke="var(--color-line-strong)" strokeDasharray="3 3" />
          <Bar dataKey="price" radius={[0, 1, 1, 0]} isAnimationActive={false}>
            {data.map((datum) => {
              const isHigh = datum.price === Math.max(...data.map((d) => d.price));
              const isLow = datum.price === Math.min(...data.map((d) => d.price));
              return (
                <Cell
                  key={datum.name}
                  fill={isHigh ? "var(--color-accent)" : isLow ? "var(--color-highlight)" : "#e0a06a"}
                />
              );
            })}
            <LabelList
              dataKey="price"
              position="right"
              formatter={(value) => formatIDR(Number(value))}
              style={{ fontSize: 10.5, fill: "var(--color-muted)", fontVariantNumeric: "tabular-nums" }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="mt-1 text-right text-[11px] uppercase tracking-[0.1em] text-muted">
        Garis putus-putus = median · satuan {unit}
      </p>
    </div>
  );
}
