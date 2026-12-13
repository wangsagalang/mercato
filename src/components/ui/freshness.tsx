import { cn } from "@/lib/utils";
import { freshnessLabel } from "@/lib/format";

export function Freshness({ date, className }: { date: string | null | undefined; className?: string }) {
  if (!date) return <span className={cn("text-[11px] text-muted", className)}>Belum ada data</span>;
  const { label, tone, days } = freshnessLabel(date);
  const dot = tone === "fresh" ? "bg-success" : tone === "recent" ? "bg-warning" : "bg-danger-fill";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap text-[11px]",
        tone === "stale" ? "text-danger" : "text-muted",
        className,
      )}
      title={`Observasi ${days} hari sebelum hari ini`}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />
      {label}
    </span>
  );
}
