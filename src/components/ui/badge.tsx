import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "forest" | "lime" | "clay" | "slate" | "outline" | "paper";

const tones: Record<Tone, string> = {
  forest: "bg-primary text-ivory",
  lime: "bg-lime text-ink",
  clay: "bg-danger-soft text-danger",
  slate: "bg-fg/5 text-muted",
  outline: "border border-line-strong text-muted",
  paper: "bg-surface border border-line text-fg",
};

export function Badge({
  children,
  tone = "slate",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-medium leading-none tracking-[0.01em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
