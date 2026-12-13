import { ExternalLink, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import type { AssistantAnswer } from "@/lib/assistant-types";

const intentLabels: Record<string, string> = {
  trend: "Analisis tren",
  comparison: "Perbandingan pasar",
  price_highest: "Harga tertinggi",
  price_lowest: "Harga terendah",
  forecast: "Estimasi baseline",
  anomaly: "Deteksi anomali",
  top_gainers: "Pergerakan pasar",
  top_losers: "Pergerakan pasar",
  info: "Informasi komoditas",
  help: "Bantuan",
};

export function AnswerView({ answer }: { answer: AssistantAnswer }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={answer.answerable ? "forest" : "clay"}>
          {intentLabels[answer.intent] ?? answer.intent}
        </Badge>
        {answer.commodity && (
          <Badge tone="outline">{answer.commodity.name}</Badge>
        )}
        <span className="text-[11px] uppercase tracking-[0.1em] text-muted">
          Dihitung backend · {formatDate(answer.generatedAt)}
        </span>
      </div>

      <div>
        <p className="label-xs">Ringkasan</p>
        <p className="mt-2 text-[15px] font-medium leading-relaxed tracking-[-0.01em]">{answer.summary}</p>
      </div>

      {answer.findings.length > 0 && (
        <div className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
          {answer.findings.slice(0, 8).map((finding, index) => (
            <div key={`${finding.label}-${index}`} className="bg-surface px-3.5 py-2.5">
              <p className="text-[11px] uppercase tracking-[0.1em] text-muted">{finding.label}</p>
              <p className="tnum mt-1 text-[12px] font-semibold leading-snug">{finding.value}</p>
            </div>
          ))}
        </div>
      )}

      <div>
        <p className="label-xs">Analisis</p>
        <div className="mt-2 space-y-2">
          {answer.analysis.map((paragraph, index) => (
            <p key={index} className="text-[12px] leading-relaxed text-muted">
              {paragraph}
            </p>
          ))}
        </div>
      </div>

      {answer.sources.length > 0 && (
        <div>
          <p className="label-xs">Sumber data</p>
          <div className="mt-2 divide-y divide-line border border-line">
            {answer.sources.map((source, index) => (
              <div key={`${source.name}-${index}`} className="flex items-start justify-between gap-4 bg-surface px-3.5 py-2.5">
                <div>
                  <p className="text-[11px] font-medium leading-snug">{source.name}</p>
                  <p className="mt-0.5 text-[11px] text-muted">{source.detail}</p>
                </div>
                <span className="shrink-0 text-[11px] uppercase tracking-[0.08em] text-muted">
                  {formatDate(source.date)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="border border-line bg-canvas/60 p-3.5">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
          <ShieldCheck className="h-3 w-3" /> Keterbatasan
        </p>
        <ul className="mt-2 space-y-1">
          {answer.limitations.map((limitation, index) => (
            <li key={index} className="text-[11.5px] leading-relaxed text-muted">
              · {limitation}
            </li>
          ))}
        </ul>
      </div>

      {answer.commodity && (
        <a
          href={`/prices/${answer.commodity.slug}`}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-accent hover:underline"
        >
          Buka data {answer.commodity.name} <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  );
}
