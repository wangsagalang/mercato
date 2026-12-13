"use client";

import { useActionState } from "react";
import { Loader2, Plus } from "lucide-react";
import {
  createCommodityAction,
  createMarketAction,
  createSourceAction,
} from "@/lib/actions/admin";
import type { ActionState } from "@/lib/action-state";
import { MessageBanner } from "@/components/admin/admin-header";

function Submit({ pending, label }: { pending: boolean; label: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-9 items-center gap-1.5 bg-primary px-4 text-[11.5px] font-medium text-ivory hover:bg-band disabled:opacity-60"
    >
      {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
      {pending ? "Menyimpan…" : label}
    </button>
  );
}

export function CommodityCreateForm({
  categories,
  units,
}: {
  categories: { id: string; name: string }[];
  units: { id: string; name: string; symbol: string }[];
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createCommodityAction, {});

  return (
    <form action={action} className="border border-line bg-surface">
      <div className="border-b border-line px-4 py-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Master data</p>
        <h2 className="mt-1 text-[13.5px] font-semibold">Tambah komoditas</h2>
      </div>
      <div className="space-y-3 p-4">
        <MessageBanner ok={state.ok} message={state.message} />
        {state.error && <MessageBanner message={state.error} />}
        <div>
          <label htmlFor="name" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Nama</label>
          <input id="name" name="name" placeholder="Contoh: Cabai Hijau Besar" className="field h-9 text-[11.5px]" required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="category_id" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Kategori</label>
            <select id="category_id" name="category_id" className="field h-9 py-0 text-[11px]" required>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="unit_id" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Satuan</label>
            <select id="unit_id" name="unit_id" className="field h-9 py-0 text-[11px]" required>
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>{unit.name} ({unit.symbol})</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="description" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Deskripsi</label>
          <textarea id="description" name="description" rows={2} maxLength={300} className="field resize-y text-[11px]" placeholder="Deskripsi singkat komoditas" />
        </div>
        <div className="border-t border-line pt-3">
          <Submit pending={pending} label="Tambah komoditas" />
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            Slug dibuat otomatis dari nama dan harus unik.
          </p>
        </div>
      </div>
    </form>
  );
}

export function MarketCreateForm({
  regions,
}: {
  regions: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createMarketAction, {});

  return (
    <form action={action} className="border border-line bg-surface">
      <div className="border-b border-line px-4 py-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Master data</p>
        <h2 className="mt-1 text-[13.5px] font-semibold">Tambah pasar</h2>
      </div>
      <div className="space-y-3 p-4">
        <MessageBanner ok={state.ok} message={state.message} />
        {state.error && <MessageBanner message={state.error} />}
        <div>
          <label htmlFor="name" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Nama pasar</label>
          <input id="name" name="name" placeholder="Contoh: Pasar Induk Cibitung" className="field h-9 text-[11.5px]" required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="region_id" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Wilayah</label>
            <select id="region_id" name="region_id" className="field h-9 py-0 text-[11px]" required>
              {regions.map((region) => (
                <option key={region.id} value={region.id}>{region.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="market_type" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Tipe</label>
            <select id="market_type" name="market_type" defaultValue="traditional" className="field h-9 py-0 text-[11px]">
              <option value="traditional">Tradisional</option>
              <option value="wholesale">Grosir / induk</option>
              <option value="modern">Modern</option>
              <option value="other">Lainnya</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="address" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Alamat</label>
          <input id="address" name="address" maxLength={200} className="field h-9 text-[11.5px]" placeholder="Jl. Contoh, Kecamatan" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="latitude" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Latitude</label>
            <input id="latitude" name="latitude" type="number" step="0.0001" min={-90} max={90} className="field h-9 text-[11.5px]" placeholder="-6.2000" />
          </div>
          <div>
            <label htmlFor="longitude" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Longitude</label>
            <input id="longitude" name="longitude" type="number" step="0.0001" min={-180} max={180} className="field h-9 text-[11.5px]" placeholder="106.8000" />
          </div>
        </div>
        <div className="border-t border-line pt-3">
          <Submit pending={pending} label="Tambah pasar" />
        </div>
      </div>
    </form>
  );
}

export function SourceCreateForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createSourceAction, {});

  return (
    <form action={action} className="border border-line bg-surface">
      <div className="border-b border-line px-4 py-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Master data</p>
        <h2 className="mt-1 text-[13.5px] font-semibold">Tambah sumber data</h2>
      </div>
      <div className="space-y-3 p-4">
        <MessageBanner ok={state.ok} message={state.message} />
        {state.error && <MessageBanner message={state.error} />}
        <div>
          <label htmlFor="name" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Nama sumber</label>
          <input id="name" name="name" className="field h-9 text-[11.5px]" placeholder="Contoh: Portal Data Pangan Daerah" required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="source_type" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Tipe</label>
            <select id="source_type" name="source_type" className="field h-9 py-0 text-[11px]">
              <option value="official">Resmi</option>
              <option value="community">Komunitas</option>
              <option value="manual">Manual</option>
              <option value="provider">Penyedia data</option>
            </select>
          </div>
          <div>
            <label htmlFor="update_frequency" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Frekuensi</label>
            <input id="update_frequency" name="update_frequency" className="field h-9 text-[11px]" placeholder="Harian" />
          </div>
        </div>
        <div>
          <label htmlFor="base_url" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">URL sumber</label>
          <input id="base_url" name="base_url" type="url" className="field h-9 text-[11.5px]" placeholder="https://" />
        </div>
        <div>
          <label htmlFor="terms_url" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">URL ketentuan</label>
          <input id="terms_url" name="terms_url" type="url" className="field h-9 text-[11.5px]" placeholder="https://" />
        </div>
        <div>
          <label htmlFor="description" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Deskripsi</label>
          <textarea id="description" name="description" rows={2} maxLength={300} className="field resize-y text-[11px]" />
        </div>
        <div className="border-t border-line pt-3">
          <Submit pending={pending} label="Tambah sumber" />
        </div>
      </div>
    </form>
  );
}
