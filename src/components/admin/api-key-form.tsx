"use client";

import { useActionState, useState } from "react";
import { Check, Copy, KeyRound, Loader2 } from "lucide-react";
import { createApiKeyAction, type ApiKeyState } from "@/lib/actions/api-keys";
import { MessageBanner } from "@/components/admin/admin-header";

export function ApiKeyForm() {
  const [state, action, pending] = useActionState<ApiKeyState, FormData>(createApiKeyAction, {});
  const [copied, setCopied] = useState(false);

  return (
    <form action={action} className="border border-line bg-surface p-5">
      <p className="label-xs">Akses pengembang</p>
      <h2 className="mt-1 text-[15px] font-semibold">Buat API key</h2>
      <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
        Key bersifat rahasia. Simpan di environment variable aplikasi Anda, jangan di repositori.
      </p>
      <div className="mt-3 space-y-3">
        <MessageBanner ok={state.ok} message={state.message} />
        {state.error && <MessageBanner message={state.error} />}

        {state.secret && (
          <div className="border border-primary/25 bg-lime-soft p-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-accent">
              Key baru — salin sekarang
            </p>
            <div className="mt-1.5 flex items-start gap-2">
              <code className="break-all font-mono text-[11px] leading-relaxed text-fg">{state.secret}</code>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(state.secret ?? "");
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="grid h-6 w-6 shrink-0 place-items-center border border-primary/30 text-accent"
                aria-label="Salin API key"
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              </button>
            </div>
          </div>
        )}

        <div>
          <label htmlFor="key-name" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            Nama penggunaan
          </label>
          <input
            id="key-name"
            name="name"
            placeholder="Contoh: dashboard-internal"
            minLength={3}
            maxLength={60}
            className="field h-9 text-[11.5px]"
            required
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-9 items-center gap-1.5 bg-primary px-4 text-[11.5px] font-medium text-ivory hover:bg-band disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
          Generate key
        </button>
      </div>
    </form>
  );
}
