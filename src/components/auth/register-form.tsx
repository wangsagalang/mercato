"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { registerAction } from "@/lib/actions/auth";
import type { AuthState } from "@/lib/action-state";

export function RegisterForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(registerAction, {});

  return (
    <form action={action} className="space-y-4">
      {state.error && (
        <div className="border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-[11.5px] leading-relaxed text-danger">
          {state.error}
        </div>
      )}

      <div>
        <label htmlFor="full_name" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
          Nama lengkap
        </label>
        <input
          id="full_name"
          name="full_name"
          autoComplete="name"
          defaultValue={state.values?.full_name}
          placeholder="Nama Anda"
          className="field h-11"
          required
        />
        {state.fieldErrors?.full_name && <p className="mt-1.5 text-[11px] text-danger">{state.fieldErrors.full_name}</p>}
      </div>

      <div>
        <label htmlFor="email" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.values?.email}
          placeholder="nama@email.com"
          className="field h-11"
          required
        />
        {state.fieldErrors?.email && <p className="mt-1.5 text-[11px] text-danger">{state.fieldErrors.email}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="password" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            Kata sandi
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="Min. 8, huruf & angka"
            className="field h-11"
            required
          />
          {state.fieldErrors?.password && <p className="mt-1.5 text-[11px] text-danger">{state.fieldErrors.password}</p>}
        </div>
        <div>
          <label htmlFor="confirm_password" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            Ulangi sandi
          </label>
          <input
            id="confirm_password"
            name="confirm_password"
            type="password"
            autoComplete="new-password"
            placeholder="Ulangi kata sandi"
            className="field h-11"
            required
          />
          {state.fieldErrors?.confirm_password && (
            <p className="mt-1.5 text-[11px] text-danger">{state.fieldErrors.confirm_password}</p>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-[13.5px] font-semibold text-ivory transition-colors hover:bg-primary-strong disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
        {pending ? "Membuat akun…" : "Buat akun"}
      </button>

      <p className="text-[11px] leading-relaxed text-muted">
        Dengan mendaftar, Anda menyetujui penggunaan data akun untuk keperluan layanan. Laporan harga
        yang Anda kirim akan melewati moderasi sebelum dipublikasikan.
      </p>

      <p className="text-center text-[11.5px] text-muted">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-medium text-accent hover:underline">
          Masuk
        </Link>
      </p>
    </form>
  );
}
