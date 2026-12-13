"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  Database,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
  LineChart,
  Menu,
  PackageSearch,
  ScrollText,
  ShieldCheck,
  Store,
  Tags,
  Users,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";

const groups = [
  {
    label: "Operasional",
    items: [
      { href: "/admin", label: "Ringkasan", icon: LayoutDashboard, exact: true },
      { href: "/admin/prices", label: "Data Harga", icon: LineChart },
      { href: "/admin/moderation", label: "Moderasi", icon: ShieldCheck, badge: true },
    ],
  },
  {
    label: "Master data",
    items: [
      { href: "/admin/commodities", label: "Komoditas", icon: PackageSearch },
      { href: "/admin/markets", label: "Pasar", icon: Store },
      { href: "/admin/taxonomy", label: "Kategori & Satuan", icon: Tags },
      { href: "/admin/sources", label: "Sumber Data", icon: Database },
    ],
  },
  {
    label: "Sistem",
    items: [
      { href: "/admin/users", label: "Pengguna", icon: Users },
      { href: "/admin/pipeline", label: "Pipeline", icon: Activity },
      { href: "/admin/audit", label: "Audit Log", icon: ScrollText },
      { href: "/admin/api-keys", label: "API Keys", icon: KeyRound },
    ],
  },
];

export function AdminShell({
  user,
  pending,
  children,
}: {
  user: { full_name: string; email: string; role: string };
  pending: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isModerator = user.role === "moderator";
  const visibleGroups = isModerator
    ? [{ label: "Operasional", items: [{ href: "/admin/moderation", label: "Moderasi", icon: ShieldCheck, badge: true }] }]
    : groups;
  const active =
    [...visibleGroups.flatMap((group) => group.items)]
      .sort((a, b) => b.href.length - a.href.length)
      .find((item) =>
        item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href),
      ) ?? visibleGroups[0]?.items[0];
  const initials = user.full_name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const nav = (
    <nav className="flex-1 overflow-y-auto px-3 py-5">
      {visibleGroups.map((group) => (
        <div key={group.label} className="mb-5">
          <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-ivory/30">
            {group.label}
          </p>
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const isActive =
                item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 border-l-2 px-2.5 py-2 text-[12px] transition-colors",
                    isActive
                      ? "border-lime bg-inverse/[0.08] text-ivory"
                      : "border-transparent text-ivory/55 hover:bg-inverse/[0.04] hover:text-ivory",
                  )}
                >
                  <item.icon className={cn("h-3.5 w-3.5", isActive ? "text-lime" : "text-ivory/40")} strokeWidth={1.7} />
                  <span className="flex-1">{item.label}</span>
                  {"badge" in item && item.badge && pending > 0 && (
                    <span className="tnum bg-lime px-1 text-[11px] font-semibold leading-4 text-ink">{pending}</span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-band lg:flex">
        <div className="border-b border-ivory/10 px-5 py-5">
          <Logo dark />
          <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-ivory/35">Ruang kerja admin</p>
        </div>
        {nav}
        <div className="border-t border-ivory/10 p-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-inverse/10 text-[11px] font-semibold text-lime">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-ivory">{user.full_name}</p>
              <p className="truncate text-[11px] uppercase tracking-[0.1em] text-ivory/35">{user.role}</p>
            </div>
          </div>
          <Link
            href="/"
            className="mt-3 flex items-center gap-1.5 border border-ivory/15 px-2.5 py-2 text-[11.5px] text-ivory/60 transition-colors hover:border-lime/40 hover:text-ivory"
          >
            <ExternalLink className="h-3 w-3" /> Lihat situs publik
          </Link>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-canvas px-4 md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="grid h-9 w-9 place-items-center border border-line-strong lg:hidden"
              aria-label="Buka menu admin"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-baseline gap-2">
              <span className="text-[11px] uppercase tracking-[0.14em] text-muted">Admin</span>
              <span className="text-line-strong">/</span>
              <span className="text-[12px] font-medium">{active?.label ?? "Ringkasan"}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle className="h-8 w-8" />
            <Link
              href="/"
              className="hidden items-center gap-1 text-[11.5px] text-muted hover:text-fg sm:flex"
            >
              Lihat situs <ExternalLink className="h-3 w-3" />
            </Link>
            <span className="hidden h-4 w-px bg-line-strong sm:block" />
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-[11px] font-semibold text-ivory">
                {initials}
              </span>
              <div className="hidden leading-tight sm:block">
                <p className="text-[11.5px] font-medium">{user.full_name}</p>
                <p className="text-[11px] uppercase tracking-[0.1em] text-muted">{user.role}</p>
              </div>
            </div>
          </div>
        </header>

        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
            <div className="absolute inset-y-0 left-0 flex w-[264px] flex-col bg-band">
              <div className="flex items-center justify-between border-b border-ivory/10 px-5 py-4">
                <Logo dark />
                <button type="button" onClick={() => setOpen(false)} className="text-ivory/60" aria-label="Tutup menu">
                  <X className="h-4 w-4" />
                </button>
              </div>
              {nav}
              <div className="border-t border-ivory/10 p-4 text-[11px] text-ivory/40">
                {user.full_name} · {user.role}
              </div>
            </div>
          </div>
        )}

        <main className="mx-auto max-w-[1440px] px-4 py-7 md:px-8 md:py-9">{children}</main>
      </div>
    </div>
  );
}
