import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  meta,
  aside,
  breadcrumb,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  aside?: ReactNode;
  breadcrumb?: { href: string; label: string }[];
  className?: string;
}) {
  return (
    <div className={cn(className)}>
      <div className="container-page pb-6 pt-8 md:pb-8 md:pt-10">
        {breadcrumb && breadcrumb.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-1.5 text-[12.5px] text-muted">
            {breadcrumb.map((item, index) => (
              <span key={item.href} className="flex items-center gap-1.5">
                {index > 0 && <span className="text-line-strong">/</span>}
                <Link href={item.href} className="hover:text-fg">
                  {item.label}
                </Link>
              </span>
            ))}
          </div>
        )}
        <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr] lg:items-end">
          <div>
            {eyebrow && <p className="label-xs text-accent">{eyebrow}</p>}
            <h1 className="display mt-2 text-[clamp(34px,4.4vw,52px)] leading-[1.02]">
              {title}
            </h1>
            {description && (
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{description}</p>
            )}
            {meta && <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-muted">{meta}</div>}
          </div>
          {aside && <div className="lg:justify-self-end">{aside}</div>}
        </div>
      </div>
    </div>
  );
}
