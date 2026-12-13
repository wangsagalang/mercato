import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function AdminHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5", className)}>
      <div>
        {eyebrow && <p className="label-xs text-accent">{eyebrow}</p>}
        <h1 className="display mt-2 text-[28px] leading-tight">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function AdminStatStrip({
  items,
}: {
  items: { label: string; value: string | number; sub?: string }[];
}) {
  return (
    <div className="grid grid-cols-2 border border-line bg-surface md:grid-cols-4">
      {items.map((item, index) => (
        <div
          key={item.label}
          className={cn(
            "px-4 py-4",
            index > 0 && "border-l border-line",
            index >= 4 && "border-t border-line",
            index === 2 && "md:border-l",
          )}
        >
          <p className="text-[11px] uppercase tracking-[0.12em] text-muted">{item.label}</p>
          <p className="tnum mt-2 text-[22px] font-semibold leading-none tracking-[-0.03em]">{item.value}</p>
          {item.sub && <p className="mt-1.5 text-[11px] leading-snug text-muted">{item.sub}</p>}
        </div>
      ))}
    </div>
  );
}

export function MessageBanner({ ok, message, errors }: { ok?: boolean; message?: string; errors?: string[] }) {
  if (!message && !errors?.length) return null;
  return (
    <div
      className={cn(
        "mb-5 border px-4 py-3 text-[11.5px] leading-relaxed",
        ok ? "border-primary/25 bg-lime-soft text-accent" : "border-danger/30 bg-danger-soft text-danger",
      )}
    >
      {message && <p>{message}</p>}
      {errors && errors.length > 0 && (
        <ul className="mt-2 space-y-1">
          {errors.map((error) => (
            <li key={error}>· {error}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
