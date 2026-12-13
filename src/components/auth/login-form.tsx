"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { loginAction } from "@/lib/actions/auth";
import type { AuthState } from "@/lib/action-state";

export function LoginForm({ next, showDemo }: { next: string; showDemo: boolean }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(loginAction, {});
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      {state.error && (
        <div className="border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-[11.5px] leading-relaxed text-danger">
          {state.error}
        </div>
      )}

      <div>
        <label htmlFor="email" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="nama@email.com"
          className="field h-11"
          required
        />
        {state.fieldErrors?.email && <p className="mt-1.5 text-[11px] text-danger">{state.fieldErrors.email}</p>}
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="password" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            Kata sandi
          </label>
        </div>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="••••••••"
          className="field h-11"
          required
        />
        {state.fieldErrors?.password && <p className="mt-1.5 text-[11px] text-danger">{state.fieldErrors.password}</p>}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-[13.5px] font-semibold text-ivory transition-colors hover:bg-primary-strong disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
        {pending ? "Memeriksa akun…" : "Masuk"}
      </button>

      {showDemo && (
        <button
          type="button"
          onClick={() => {
            setEmail("demo@mercato.id");
            setPassword("Mercato123!");
          }}
          className="w-full rounded-2xl border border-dashed border-line-strong px-3.5 py-3 text-left text-[12px] leading-relaxed text-muted transition-colors hover:border-primary hover:text-fg"
        >
          <span className="font-medium text-accent">Gunakan akun demo</span> — demo@mercato.id ·
          Mercato123! (isi otomatis, lalu tekan Masuk)
        </button>
      )}

      <p className="pt-1 text-center text-[11.5px] text-muted">
        Belum punya akun?{" "}
        <Link href="/register" className="font-medium text-accent hover:underline">
          Buat akun gratis
        </Link>
      </p>
    </form>
  );
}
