"use client";

import { useActionState, useRef } from "react";
import { Download, FileUp, Loader2, UploadCloud } from "lucide-react";
import { importCsvAction } from "@/lib/actions/import";
import type { ActionState } from "@/lib/action-state";
import { MessageBanner } from "@/components/admin/admin-header";
import { CSV_TEMPLATE } from "@/lib/csv";

export function CsvImportForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(importCsvAction, {});
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  return (
    <form action={action} className="border border-line bg-surface">
      <div className="border-b border-line px-5 py-4">
        <p className="label-xs">Bulk import</p>
        <h2 className="mt-1 text-[16px] font-semibold tracking-tight">Unggah observasi harga</h2>
        <p className="mt-1.5 max-w-2xl text-[11px] leading-relaxed text-muted">
          Impor divalidasi per baris. Duplikat berdasarkan kombinasi komoditas, pasar, tanggal, dan
          sumber dilewati secara otomatis.
        </p>
      </div>

      <div className="space-y-4 p-5">
        <MessageBanner ok={state.ok} message={state.message} errors={state.errors} />
        {state.error && !state.message && <MessageBanner message={state.error} />}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="file" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              File CSV (maks. 4 MB)
            </label>
            <label
              htmlFor="file"
              className="flex h-[120px] cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-line-strong bg-canvas/40 text-center transition-colors hover:border-primary hover:bg-lime-soft/20"
            >
              <UploadCloud className="h-5 w-5 text-muted" strokeWidth={1.5} />
              <span className="text-[11px] font-medium">Pilih file .csv</span>
              <span className="text-[11px] text-muted">UTF-8, pemisah koma atau titik koma</span>
              <input id="file" name="file" type="file" accept=".csv,text/csv" className="sr-only" />
            </label>
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="csv_text" className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                Atau tempel isi CSV
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (textareaRef.current) textareaRef.current.value = CSV_TEMPLATE;
                  }}
                  className="text-[11px] font-medium text-accent hover:underline"
                >
                  Isi contoh
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([CSV_TEMPLATE], { type: "text/csv;charset=utf-8" });
                    const url = URL.createObjectURL(blob);
                    const anchor = document.createElement("a");
                    anchor.href = url;
                    anchor.download = "mercato-template.csv";
                    anchor.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
                >
                  <Download className="h-3 w-3" /> Template
                </button>
              </div>
            </div>
            <textarea
              ref={textareaRef}
              id="csv_text"
              name="csv_text"
              rows={5}
              placeholder={"commodity,market,price,unit,date,source,reference\nberas-premium,pasar-johar,15400,kg,2026-01-15,Panel Harga Pangan — Badan Pangan Nasional,Import manual"}
              className="field min-h-[120px] resize-y font-mono text-[11.5px] leading-relaxed"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="max-w-md text-[11px] leading-relaxed text-muted">
            Baris ditolak bila komoditas/pasar tidak dikenal, harga tidak wajar, satuan tidak sesuai,
            atau tanggal tidak valid. Maksimal 5.000 baris per proses.
          </p>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-10 items-center gap-2 bg-primary px-5 text-[12px] font-medium text-ivory hover:bg-band disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}
            {pending ? "Memproses…" : "Jalankan impor"}
          </button>
        </div>
      </div>
    </form>
  );
}
