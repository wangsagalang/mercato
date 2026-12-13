import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPct } from "@/lib/format";

export function Change({
  value,
  suffix = "%",
  showIcon = true,
  className,
  tone = "auto",
}: {
  value: number | null | undefined;
  suffix?: string;
  showIcon?: boolean;
  className?: string;
  tone?: "auto" | "inverse" | "muted";
}) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return <span className={cn("tnum text-muted", className)}>—</span>;
  }
  const up = value > 0.01;
  const down = value < -0.01;
  const Icon = up ? ArrowUpRight : down ? ArrowDownRight : Minus;
  const color =
    tone === "muted"
      ? "text-muted"
      : tone === "inverse"
        ? up
          ? "text-lime"
          : down
            ? "text-[#ff6961]"
            : "text-ivory/70"
        : up
          ? "text-success"
          : down
            ? "text-danger"
            : "text-muted";

  return (
    <span className={cn("tnum inline-flex items-center gap-0.5 font-medium tabular-nums", color, className)}>
      {showIcon && <Icon className="h-3.5 w-3.5" strokeWidth={2} />}
      {suffix === "%" ? formatPct(value) : `${value > 0 ? "+" : ""}${value.toLocaleString("id-ID")}${suffix}`}
    </span>
  );
}
