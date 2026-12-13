import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionHeader({
  index,
  eyebrow,
  title,
  description,
  action,
  className,
  tone = "light",
}: {
  index?: string;
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  tone?: "light" | "dark";
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-4 pb-3",
        className,
      )}
    >
      <div className="max-w-2xl">
        {(index || eyebrow) && (
          <div className="mb-2 flex items-center gap-2">
            {index && (
              <span
                className={cn(
                  "tnum text-[11px] font-medium",
                  tone === "dark" ? "text-lime" : "text-accent",
                )}
              >
                {index}
              </span>
            )}
            {eyebrow && (
              <span className={cn("label-xs", tone === "dark" ? "text-ivory/50" : "text-muted")}>
                {eyebrow}
              </span>
            )}
          </div>
        )}
        <h2
          className={cn(
            "display text-[22px] tracking-[-0.02em] sm:text-[26px]",
            tone === "dark" && "text-ivory",
          )}
        >
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              "mt-2 max-w-xl text-[13px] leading-relaxed",
              tone === "dark" ? "text-ivory/60" : "text-muted",
            )}
          >
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function TextLink({
  href,
  children,
  className,
  dark = false,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  dark?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-1 text-[12px] font-medium",
        dark ? "text-lime hover:text-lime/80" : "text-accent hover:text-accent-strong",
        className,
      )}
    >
      {children}
      <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </Link>
  );
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-16 text-center", className)}>
      <div className="mb-5 grid h-12 w-12 place-items-center border border-line-strong bg-surface">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-muted" fill="none" stroke="currentColor" strokeWidth="1.3">
          <path d="M4 19V9M10 19V5M16 19v-7M22 19H2" />
        </svg>
      </div>
      <h3 className="text-[16px] font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-muted">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
