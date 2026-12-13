import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, dark = false }: { className?: string; dark?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="MERCATO — beranda"
      className={cn("group inline-flex items-baseline gap-2", className)}
    >
      <span
        className={cn(
          "text-[20px] font-semibold leading-none tracking-[-0.05em]",
          dark ? "text-ivory" : "text-fg",
        )}
      >
        MERCATO
      </span>
      <span className="mb-[3px] h-1.5 w-1.5 rounded-full bg-lime transition-transform group-hover:scale-125" />
    </Link>
  );
}
