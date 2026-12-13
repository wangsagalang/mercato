"use client";

import { useActionState } from "react";
import { KeyRound, Loader2, Save } from "lucide-react";
import {
  changePasswordAction,
  logoutAllSessionsAction,
  updateProfileAction,
} from "@/lib/actions/settings";
import type { ActionState } from "@/lib/action-state";
import { MessageBanner } from "@/components/admin/admin-header";

export function ProfileForm({ fullName }: { fullName: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateProfileAction, {});
  return (
    <form action={action} className="border border-line bg-surface p-5">
      <p className="label-xs">Profil</p>
      <h2 className="mt-1 text-[15px] font-semibold">Informasi akun</h2>
      <div className="mt-4 space-y-3">
        <MessageBanner ok={state.ok} message={state.message} />
        {state.error && <MessageBanner message={state.error} />}
        <div>
          <label htmlFor="full_name" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            Nama lengkap
          </label>
          <input id="full_name" name="full_name" defaultValue={fullName} minLength={2} maxLength={80} className="field h-10" required />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-9 items-center gap-1.5 bg-primary px-4 text-[11.5px] font-medium text-ivory hover:bg-band disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Simpan profil
        </button>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(changePasswordAction, {});
  return (
    <div className="border border-line bg-surface p-5">
      <form action={action} className="space-y-3">
        <div>
          <p className="label-xs">Keamanan</p>
          <h2 className="mt-1 text-[15px] font-semibold">Ubah kata sandi</h2>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            Minimal 8 karakter, memuat huruf dan angka. Semua sesi lain akan dikeluarkan setelah perubahan.
          </p>
        </div>
        <MessageBanner ok={state.ok} message={state.message} />
        {state.error && <MessageBanner message={state.error} />}
        <div>
          <label htmlFor="current_password" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            Kata sandi saat ini
          </label>
          <input id="current_password" name="current_password" type="password" autoComplete="current-password" className="field h-10" required />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="new_password" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Kata sandi baru
            </label>
            <input id="new_password" name="new_password" type="password" autoComplete="new-password" className="field h-10" required />
          </div>
          <div>
            <label htmlFor="confirm_password" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Ulangi kata sandi baru
            </label>
            <input id="confirm_password" name="confirm_password" type="password" autoComplete="new-password" className="field h-10" required />
          </div>
        </div>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-9 items-center gap-1.5 bg-primary px-4 text-[11.5px] font-medium text-ivory hover:bg-band disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
          Perbarui kata sandi
        </button>
      </form>
      <div className="mt-5 border-t border-line pt-4">
        <form action={logoutAllSessionsAction}>
          <button type="submit" className="text-[11.5px] font-medium text-danger hover:underline">
            Keluar dari semua perangkat
          </button>
        </form>
      </div>
    </div>
  );
}
