"use client";

import { useActionState } from "react";
import { Loader2, Plus } from "lucide-react";
import { createCategoryAction, createUnitAction } from "@/lib/actions/taxonomy";
import type { ActionState } from "@/lib/action-state";
import { MessageBanner } from "@/components/admin/admin-header";

export function CategoryCreateForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createCategoryAction, {});
  return (
    <form action={action} className="border border-line bg-surface p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Tambah kategori</p>
      <div className="mt-3 space-y-2.5">
        <MessageBanner ok={state.ok} message={state.message} />
        {state.error && <MessageBanner message={state.error} />}
        <input name="name" placeholder="Nama kategori" className="field h-9 text-[11.5px]" required />
        <input name="description" placeholder="Deskripsi singkat (opsional)" className="field h-9 text-[11.5px]" />
        <button type="submit" disabled={pending} className="inline-flex h-8 items-center gap-1.5 bg-primary px-3 text-[11px] font-medium text-ivory hover:bg-band disabled:opacity-60">
          {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
          Tambah
        </button>
      </div>
    </form>
  );
}

export function UnitCreateForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createUnitAction, {});
  return (
    <form action={action} className="border border-line bg-surface p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Tambah satuan</p>
      <div className="mt-3 space-y-2.5">
        <MessageBanner ok={state.ok} message={state.message} />
        {state.error && <MessageBanner message={state.error} />}
        <div className="grid grid-cols-2 gap-2">
          <input name="name" placeholder="Nama, cth. Kilogram" className="field h-9 text-[11.5px]" required />
          <input name="symbol" placeholder="Simbol, cth. kg" className="field h-9 text-[11.5px]" required />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input name="conversion_group" placeholder="Grup konversi" className="field h-9 text-[11.5px]" />
          <input name="description" placeholder="Deskripsi" className="field h-9 text-[11.5px]" />
        </div>
        <button type="submit" disabled={pending} className="inline-flex h-8 items-center gap-1.5 bg-primary px-3 text-[11px] font-medium text-ivory hover:bg-band disabled:opacity-60">
          {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
          Tambah
        </button>
      </div>
    </form>
  );
}
