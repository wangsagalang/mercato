"use client";

import { useActionState, useState } from "react";
import { BellPlus, Loader2 } from "lucide-react";
import { createPriceAlertAction } from "@/lib/actions/alerts";
import type { ActionState } from "@/lib/action-state";
import { MessageBanner } from "@/components/admin/admin-header";

export function AlertForm({
  commodities,
  markets,
  defaultCommodityId,
  defaultMarketId,
  redirectTo,
  compact = false,
}: {
  commodities: { id: string; name: string; unit_symbol: string }[];
  markets: { id: string; name: string; region_name: string }[];
  defaultCommodityId?: string;
  defaultMarketId?: string;
  redirectTo?: string;
  compact?: boolean;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    createPriceAlertAction,
    {},
  );
  const [condition, setCondition] = useState("above");

  return (
    <form action={action} className={compact ? "" : "border border-line bg-surface p-5"}>
      {!compact && (
        <div className="mb-4">
          <p className="label-xs">Notifikasi</p>
          <h2 className="mt-1 text-[15px] font-semibold">Buat peringatan harga</h2>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            Notifikasi in-app dikirim ketika ambang terpenuhi. Maksimal satu kali per 24 jam per
            peringatan.
          </p>
        </div>
      )}
      <div className={compact ? "space-y-2.5 p-5" : "space-y-3"}>
        <MessageBanner ok={state.ok} message={state.message} />
        {state.error && <MessageBanner message={state.error} />}
        {redirectTo && <input type="hidden" name="redirect_to" value={redirectTo} />}

        <div className={compact ? "" : "grid gap-3 sm:grid-cols-2"}>
          <div>
            <label htmlFor={`alert-commodity-${compact ? "detail" : "page"}`} className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Komoditas
            </label>
            <select
              id={`alert-commodity-${compact ? "detail" : "page"}`}
              name="commodity_id"
              defaultValue={defaultCommodityId}
              className="field h-9 w-full py-0 text-[11.5px]"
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
            <label htmlFor={`alert-market-${compact ? "detail" : "page"}`} className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Pasar
            </label>
            <select
              id={`alert-market-${compact ? "detail" : "page"}`}
              name="market_id"
              defaultValue={defaultMarketId ?? ""}
              className="field h-9 w-full py-0 text-[11.5px]"
            >
              <option value="">Semua pasar</option>
              {markets.map((market) => (
                <option key={market.id} value={market.id}>
                  {market.name} — {market.region_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-[1.2fr_0.8fr] gap-2">
          <div>
            <label htmlFor={`alert-condition-${compact ? "detail" : "page"}`} className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Kondisi
            </label>
            <select
              id={`alert-condition-${compact ? "detail" : "page"}`}
              name="condition_type"
              value={condition}
              onChange={(event) => setCondition(event.target.value)}
              className="field h-9 w-full py-0 text-[11.5px]"
            >
              <option value="above">Harga ≥ ambang</option>
              <option value="below">Harga ≤ ambang</option>
              <option value="change_pct">Perubahan 7 hari ≥ ambang</option>
            </select>
          </div>
          <div>
            <label htmlFor={`alert-threshold-${compact ? "detail" : "page"}`} className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Ambang {condition === "change_pct" ? "(%)" : "(Rp)"}
            </label>
            <input
              id={`alert-threshold-${compact ? "detail" : "page"}`}
              name="threshold_value"
              type="number"
              min={condition === "change_pct" ? 0.1 : 1}
              step={condition === "change_pct" ? 0.1 : 1}
              placeholder={condition === "change_pct" ? "5" : "75000"}
              className="field h-9 w-full text-[11.5px]"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 bg-primary px-3 text-[11px] font-medium text-ivory hover:bg-band disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BellPlus className="h-3.5 w-3.5" />}
          {pending ? "Menyimpan…" : "Buat peringatan"}
        </button>
      </div>
    </form>
  );
}
