"use client";

import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";
import { updateMarketAction, updateSourceAction } from "@/lib/actions/admin";
import type { ActionState } from "@/lib/action-state";
import { MessageBanner } from "@/components/admin/admin-header";

export function MarketEditForm({
  market,
  regions,
}: {
  market: {
    id: string;
    name: string;
    region_id: string;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
    market_type: string;
  };
  regions: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateMarketAction, {});

  return (
    <form action={action} className="border border-line bg-surface">
      <div className="border-b border-line px-5 py-4">
        <p className="label-xs">Master data</p>
        <h2 className="mt-1 text-[16px] font-semibold">Edit informasi pasar</h2>
        <p className="mt-1 text-[11.5px] text-muted">
          Slug pasar tidak diubah agar tautan dan data historis tetap stabil.
        </p>
      </div>
      <div className="space-y-4 p-5">
        <MessageBanner ok={state.ok} message={state.message} />
        {state.error && <MessageBanner message={state.error} />}
        <input type="hidden" name="id" value={market.id} />

        <div>
          <label htmlFor="name" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            Nama pasar
          </label>
          <input id="name" name="name" defaultValue={market.name} minLength={3} maxLength={100} className="field h-10" required />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="region_id" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Wilayah
            </label>
            <select id="region_id" name="region_id" defaultValue={market.region_id} className="field h-10 py-0 text-[12px]" required>
              {regions.map((region) => (
                <option key={region.id} value={region.id}>{region.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="market_type" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Tipe pasar
            </label>
            <select id="market_type" name="market_type" defaultValue={market.market_type} className="field h-10 py-0 text-[12px]">
              <option value="traditional">Tradisional</option>
              <option value="wholesale">Grosir / induk</option>
              <option value="modern">Modern</option>
              <option value="other">Lainnya</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="address" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            Alamat
          </label>
          <input id="address" name="address" defaultValue={market.address ?? ""} maxLength={200} className="field h-10" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="latitude" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Latitude
            </label>
            <input id="latitude" name="latitude" type="number" step="0.0001" min={-90} max={90} defaultValue={market.latitude ?? ""} className="field h-10" />
          </div>
          <div>
            <label htmlFor="longitude" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Longitude
            </label>
            <input id="longitude" name="longitude" type="number" step="0.0001" min={-180} max={180} defaultValue={market.longitude ?? ""} className="field h-10" />
          </div>
        </div>

        <div className="border-t border-line pt-4">
          <button type="submit" disabled={pending} className="inline-flex h-9 items-center gap-1.5 bg-primary px-4 text-[11.5px] font-medium text-ivory hover:bg-band disabled:opacity-60">
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Simpan perubahan
          </button>
        </div>
      </div>
    </form>
  );
}

export function SourceEditForm({
  source,
}: {
  source: {
    id: string;
    name: string;
    source_type: string;
    base_url: string | null;
    description: string | null;
    update_frequency: string | null;
    terms_url: string | null;
  };
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateSourceAction, {});

  return (
    <form action={action} className="border border-line bg-surface">
      <div className="border-b border-line px-5 py-4">
        <p className="label-xs">Master data</p>
        <h2 className="mt-1 text-[16px] font-semibold">Edit sumber data</h2>
      </div>
      <div className="space-y-4 p-5">
        <MessageBanner ok={state.ok} message={state.message} />
        {state.error && <MessageBanner message={state.error} />}
        <input type="hidden" name="id" value={source.id} />

        <div>
          <label htmlFor="name" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Nama sumber</label>
          <input id="name" name="name" defaultValue={source.name} minLength={3} maxLength={120} className="field h-10" required />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="source_type" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Tipe</label>
            <select id="source_type" name="source_type" defaultValue={source.source_type} className="field h-10 py-0 text-[12px]">
              <option value="official">Resmi</option>
              <option value="community">Komunitas</option>
              <option value="manual">Manual</option>
              <option value="provider">Penyedia data</option>
            </select>
          </div>
          <div>
            <label htmlFor="update_frequency" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Frekuensi</label>
            <input id="update_frequency" name="update_frequency" defaultValue={source.update_frequency ?? ""} className="field h-10" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="base_url" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">URL sumber</label>
            <input id="base_url" name="base_url" type="url" defaultValue={source.base_url ?? ""} className="field h-10" />
          </div>
          <div>
            <label htmlFor="terms_url" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">URL ketentuan</label>
            <input id="terms_url" name="terms_url" type="url" defaultValue={source.terms_url ?? ""} className="field h-10" />
          </div>
        </div>

        <div>
          <label htmlFor="description" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Deskripsi</label>
          <textarea id="description" name="description" rows={3} defaultValue={source.description ?? ""} maxLength={300} className="field resize-y" />
        </div>

        <div className="border-t border-line pt-4">
          <button type="submit" disabled={pending} className="inline-flex h-9 items-center gap-1.5 bg-primary px-4 text-[11.5px] font-medium text-ivory hover:bg-band disabled:opacity-60">
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Simpan perubahan
          </button>
        </div>
      </div>
    </form>
  );
}
