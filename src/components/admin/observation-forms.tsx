"use client";

import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";
import { updateObservationAction, deleteObservationAction } from "@/lib/actions/admin";
import type { ActionState } from "@/lib/action-state";
import { MessageBanner } from "@/components/admin/admin-header";
import { formatIDR } from "@/lib/format";

export function ObservationEditForm({
  observation,
}: {
  observation: {
    id: string;
    commodity_name: string;
    market_name: string;
    unit_symbol: string;
    price: number;
    observation_date: string;
  };
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateObservationAction, {});

  return (
    <form action={action} className="border border-line bg-surface">
      <div className="border-b border-line px-5 py-4">
        <p className="label-xs">Koreksi observasi</p>
        <h2 className="mt-1 text-[16px] font-semibold tracking-tight">
          {observation.commodity_name} · {observation.market_name}
        </h2>
        <p className="mt-1 text-[11.5px] text-muted">
          Harga saat ini {formatIDR(observation.price)} per {observation.unit_symbol}.
        </p>
      </div>
      <div className="space-y-4 p-5">
        <MessageBanner ok={state.ok} message={state.message} />
        {state.error && <MessageBanner message={state.error} />}
        <input type="hidden" name="id" value={observation.id} />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="price" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Harga baru (Rp / {observation.unit_symbol})
            </label>
            <input
              id="price"
              name="price"
              type="number"
              min={1}
              defaultValue={observation.price}
              className="field h-10"
              required
            />
          </div>
          <div>
            <label htmlFor="observation_date" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Tanggal observasi
            </label>
            <input
              id="observation_date"
              name="observation_date"
              type="date"
              defaultValue={observation.observation_date}
              className="field h-10"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="reason" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            Alasan perubahan <span className="text-danger">*</span>
          </label>
          <textarea
            id="reason"
            name="reason"
            rows={3}
            minLength={5}
            placeholder="Contoh: koreksi salah input harga; verifikasi ulang dari sumber resmi."
            className="field resize-y"
            required
          />
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
            Alasan disimpan bersama nilai lama dan baru pada audit log. Minimal 5 karakter.
          </p>
        </div>

        <div className="border-t border-line pt-4">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-9 items-center gap-1.5 bg-primary px-4 text-[11.5px] font-medium text-ivory hover:bg-band disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Simpan perubahan
          </button>
        </div>
      </div>
    </form>
  );
}

export function ObservationDeleteForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(deleteObservationAction, {});

  return (
    <form action={action} className="border border-danger/30 bg-surface">
      <div className="border-b border-danger/20 px-5 py-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-danger">Zona berbahaya</p>
        <h2 className="mt-1 text-[13px] font-semibold">Hapus observasi</h2>
      </div>
      <div className="space-y-3 p-5">
        {state.error && <MessageBanner message={state.error} />}
        <input type="hidden" name="id" value={id} />
        <p className="text-[11.5px] leading-relaxed text-muted">
          Penghapusan bersifat permanen untuk baris ini. Nilai lama tetap tersimpan di audit log.
        </p>
        <textarea
          name="reason"
          rows={2}
          placeholder="Alasan penghapusan (wajib)"
          className="field resize-y text-[11px]"
          required
        />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-8 items-center gap-1.5 border border-danger px-3 text-[11px] font-medium text-danger hover:bg-danger-fill hover:text-white disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
          Hapus observasi
        </button>
      </div>
    </form>
  );
}
