"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, LayoutDashboard } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";

const links = [
  { href: "/overview", label: "Ikhtisar" },
  { href: "/prices", label: "Harga" },
  { href: "/compare", label: "Bandingkan" },
  { href: "/intelligence", label: "Intelijen" },
  { href: "/assistant", label: "Asisten" },
  { href: "/community", label: "Komunitas" },
];

export function SiteHeader({
  user,
  todayLabel,
  readOnly = false,
}: {
  user: { full_name: string; role: string } | null;
  todayLabel: string;
  readOnly?: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const initials = user?.full_name
    ?.split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-canvas/80 backdrop-blur-xl backdrop-saturate-150">
      <div className="container-page flex h-14 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi utama">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={cn(
                  "rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors",
                  isActive(link.href) ? "bg-fg/[0.07] text-fg" : "text-muted hover:text-fg",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden text-[11.5px] text-muted xl:block">{todayLabel}</span>
          <span className="hidden h-4 w-px bg-line xl:block" />
          <ThemeToggle />
          {user ? (
            <Link
              href="/dashboard"
              className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 text-[13px] font-medium text-fg transition-colors hover:bg-fg/5"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-[11px] font-semibold text-ivory">
                {initials || "M"}
              </span>
              <span className="hidden sm:block">{user.full_name.split(" ")[0]}</span>
              <LayoutDashboard className="h-3.5 w-3.5 text-muted sm:hidden" />
            </Link>
          ) : readOnly ? (
            <span className="hidden rounded-full bg-fg/[0.06] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted sm:inline">
              Demo
            </span>
          ) : (
            <div className="hidden items-center gap-1 sm:flex">
              <Link href="/login" className="rounded-full px-3 py-2 text-[13px] font-medium text-accent hover:bg-fg/5">
                Masuk
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-[13px] font-semibold text-ivory transition-colors hover:bg-primary-strong"
              >
                Daftar
              </Link>
            </div>
          )}
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface text-fg transition-colors hover:bg-fg/5 lg:hidden"
            aria-expanded={open}
            aria-label={open ? "Tutup menu" : "Buka menu"}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-canvas/95 backdrop-blur-xl lg:hidden">
          <nav className="container-page grid gap-1 py-3" aria-label="Navigasi seluler">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={cn(
                  "rounded-xl px-3 py-3 text-[15px] font-medium",
                  isActive(link.href) ? "bg-fg/[0.06] text-fg" : "text-fg hover:bg-fg/5",
                )}
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 flex gap-2 border-t border-line pt-3">
              {user ? (
                <Link
                  href="/dashboard"
                  onClick={() => setOpen(false)}
                  className="flex h-11 flex-1 items-center justify-center rounded-full bg-primary text-[14px] font-semibold text-ivory"
                >
                  Dashboard
                </Link>
              ) : readOnly ? (
                <p className="px-2 py-2 text-[12px] leading-relaxed text-muted">
                  Mode demo read-only. Login, laporan, dan admin dinonaktifkan.
                </p>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="flex h-11 flex-1 items-center justify-center rounded-full border border-line-strong bg-surface text-[14px] font-semibold"
                  >
                    Masuk
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setOpen(false)}
                    className="flex h-11 flex-1 items-center justify-center rounded-full bg-primary text-[14px] font-semibold text-ivory"
                  >
                    Daftar
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
