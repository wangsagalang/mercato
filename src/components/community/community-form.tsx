"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitCommunityPriceAction } from "@/lib/actions/user";
import type { ActionState } from "@/lib/action-state";
import { todayWIB } from "@/lib/format";

interface Option {
  id: string;
  name: string;
  region_name?: string;
  unit_symbol?: string;
}

export function CommunityForm({
  commodities,
  markets,
  loggedIn,
  readOnly = false,
}: {
  commodities: Option[];
  markets: Option[];
  loggedIn: boolean;
  readOnly?: boolean;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    submitCommunityPriceAction,
    {},
  );
  const formRef = useRef<HTMLFormElement>(null);
  const [commodityId, setCommodityId] = useState(commodities[0]?.id ?? "");
  const selected = commodities.find((item) => item.id === commodityId);
  const today = todayWIB();
  const draftKey = "mercato-community-draft";

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(draftKey);
    } catch {
      return;
    }
    const form = formRef.current;
    if (!raw || !form) return;
    try {
      const draft = JSON.parse(raw) as Record<string, string>;
      for (const [name, value] of Object.entries(draft)) {
        const field = form.elements.namedItem(name);
        if (
          field instanceof HTMLInputElement ||
          field instanceof HTMLSelectElement ||
          field instanceof HTMLTextAreaElement
        ) {
          field.value = value;
          if (name === "commodity_id") setCommodityId(value);
        }
      }
    } catch {
      try {
        localStorage.removeItem(draftKey);
      } catch {
        /* storage blocked */
      }
    }
  }, []);

  function saveDraft() {
    const form = formRef.current;
    if (!form) return;
    const draft: Record<string, string> = {};
    for (const [key, value] of new FormData(form).entries()) {
      if (key.startsWith("$") || key === "evidence_file" || typeof value !== "string") continue;
      draft[key] = value;
    }
    try {
      localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      /* storage blocked */
    }
  }

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      setCommodityId(commodities[0]?.id ?? "");
      try {
        localStorage.removeItem(draftKey);
      } catch {
        /* storage blocked */
      }
    }
  }, [state, commodities]);

  if (!loggedIn) {
    return (
      <section className="ios-card p-5">
        <p className="label-xs text-accent">Kontribusi</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-5">
          <div>
            <h2 className="display text-[clamp(24px,3vw,32px)]">
              {readOnly ? "Mode demo: laporan dinonaktifkan." : "Masuk untuk mengirim laporan."}
            </h2>
            <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted">
              {readOnly
                ? "Laporan komunitas yang sudah ada tetap bisa dilihat. Pengiriman laporan baru dinonaktifkan karena demo ini berjalan read-only."
                : "Kontribusi harga memerlukan akun agar laporan dapat ditelusuri dan dimoderasi. Anda tetap dapat melihat data publik tanpa masuk."}
            </p>
          </div>
          {readOnly ? (
            <span className="inline-flex h-11 shrink-0 items-center rounded-full bg-fg/[0.06] px-5 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">
              Read-only
            </span>
          ) : (
            <a
              href="/login?next=%2Fcommunity"
              className="inline-flex h-11 shrink-0 items-center rounded-full bg-primary px-5 text-[13px] font-semibold text-ivory transition-colors hover:bg-primary-strong"
            >
              Masuk atau daftar
            </a>
          )}
        </div>
      </section>
    );
  }

  return (
    <form ref={formRef} action={action} onInput={saveDraft} className="border border-line bg-surface">
      <div className="border-b border-line px-5 py-4">
        <p className="label-xs">Formulir kontribusi</p>
        <h2 className="mt-1 text-[17px] font-semibold tracking-tight">Laporkan harga yang Anda amati</h2>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
          Isi sesuai kondisi di lapangan. Laporan tidak langsung tampil — moderator memeriksa
          kelengkapan dan kemungkinan duplikasi.
        </p>
      </div>

      <div className="space-y-4 p-5">
        {state.ok && (
          <div className="flex items-start gap-2 border border-primary/25 bg-lime-soft px-3.5 py-3 text-[11.5px] leading-relaxed text-accent">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {state.message}
          </div>
        )}
        {state.error && (
          <div className="border border-danger/30 bg-danger-soft px-3.5 py-3 text-[11.5px] leading-relaxed text-danger">
            {state.error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="commodity_id" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Komoditas
            </label>
            <select
              id="commodity_id"
              name="commodity_id"
              value={commodityId}
              onChange={(event) => setCommodityId(event.target.value)}
              className="field h-10 text-[12.5px]"
              required
            >
              {commodities.map((commodity) => (
                <option key={commodity.id} value={commodity.id}>
                  {commodity.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="market_id" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Pasar
            </label>
            <select id="market_id" name="market_id" className="field h-10 text-[12.5px]" required>
              {markets.map((market) => (
                <option key={market.id} value={market.id}>
                  {market.name} — {market.region_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1.2fr_1fr_0.8fr]">
          <div>
            <label htmlFor="price" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Harga
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] text-muted">Rp</span>
              <input
                id="price"
                name="price"
                type="number"
                min={1}
                max={50000000}
                step={1}
                inputMode="numeric"
                placeholder="58000"
                className="field h-10 pl-8"
                required
              />
            </div>
          </div>
          <div>
            <label htmlFor="observation_date" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Tanggal amati
            </label>
            <input
              id="observation_date"
              name="observation_date"
              type="date"
              defaultValue={today}
              max={today}
              className="field h-10"
              required
            />
          </div>
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Satuan</p>
            <div className="flex h-10 items-center border border-line bg-canvas px-3 text-[12px] text-muted">
              per {selected?.unit_symbol ?? "kg"}
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="evidence_file" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            Foto bukti <span className="font-normal normal-case tracking-normal text-muted">(opsional)</span>
          </label>
          <input
            id="evidence_file"
            name="evidence_file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="block w-full border border-line bg-canvas/40 px-3 py-2 text-[11px] text-muted file:mr-3 file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-[11.5px] file:font-medium file:text-ivory"
          />
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
            JPG, PNG, atau WebP maks. 3 MB. Hanya moderator dan admin yang dapat membuka file bukti.
          </p>
        </div>

        <div>
          <label htmlFor="evidence_url" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            Atau URL bukti <span className="font-normal normal-case tracking-normal text-muted">(opsional)</span>
          </label>
          <input
            id="evidence_url"
            name="evidence_url"
            type="url"
            placeholder="https://… (foto label harga, nota, atau tautan)"
            className="field h-10"
          />
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
            Gunakan tautan publik hanya jika Anda tidak mengunggah file. Jangan memuat data pribadi
            yang tidak diperlukan.
          </p>
        </div>

        <div>
          <label htmlFor="notes" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            Catatan <span className="font-normal normal-case tracking-normal text-muted">(opsional)</span>
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={3}
            maxLength={500}
            placeholder="Kualitas komoditas, ukuran kemasan, kondisi pasokan, atau informasi relevan lain."
            className="field resize-y"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="max-w-xs text-[11px] leading-relaxed text-muted">
            Harga menyimpang &gt;35% dari observasi terakhir akan otomatis ditandai untuk pemeriksaan.
          </p>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-10 items-center gap-2 bg-primary px-5 text-[12px] font-medium text-ivory transition-colors hover:bg-band disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            {pending ? "Mengirim…" : "Kirim laporan"}
          </button>
        </div>
      </div>
    </form>
  );
}
