import Link from "next/link";
import { getHighlights } from "@/lib/queries";
import { formatIDR, formatPct } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MarqueeToggle } from "@/components/site/marquee-toggle";

export function Ticker() {
  const { gainers, losers } = getHighlights();
  const items = [...gainers.slice(0, 3), ...losers.slice(0, 3)].filter((item) => item.latest_avg);

  return (
    <div className="container-page pt-3">
      <div className="marquee overflow-hidden rounded-2xl bg-band text-ivory shadow-sm">
        <div className="flex items-stretch py-1.5 pl-1.5">
          <div className="relative z-10 flex shrink-0 items-center gap-2 rounded-full bg-primary px-3">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory/85">
              Contoh data
            </span>
          </div>
          <div className="hidden shrink-0 items-center px-3 text-[11px] uppercase tracking-[0.12em] text-ivory/55 sm:flex">
            Pergerakan 7 hari
          </div>
          <div className="relative flex-1 overflow-hidden py-[7px]">
            <div className="marquee-track flex w-max items-center">
              {[...items, ...items].map((item, index) => (
                <Link
                  key={`${item.id}-${index}`}
                  href={`/prices/${item.slug}`}
                  className="flex items-center gap-2.5 whitespace-nowrap px-5 transition-opacity hover:opacity-80"
                  aria-hidden={index >= items.length}
                  tabIndex={index >= items.length ? -1 : undefined}
                >
                  <span className="text-[11.5px] font-medium text-ivory/90">{item.name}</span>
                  <span className="tnum font-mono text-[11.5px] text-ivory/55">{formatIDR(item.latest_avg)}</span>
                  <span
                    className={cn(
                      "tnum font-mono text-[11px] font-medium",
                      (item.change_pct ?? 0) >= 0 ? "text-[#30d158]" : "text-[#ff6961]",
                    )}
                  >
                    {formatPct(item.change_pct)}
                  </span>
                  <span className="h-1 w-1 rounded-full bg-inverse/20" />
                </Link>
              ))}
            </div>
          </div>
          <MarqueeToggle />
        </div>
      </div>
    </div>
  );
}
