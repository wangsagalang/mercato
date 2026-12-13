"use client";

import { useActionState, useRef, useState } from "react";
import { ArrowUpRight, Loader2, Sparkles } from "lucide-react";
import { askAssistantAction } from "@/lib/actions/assistant";
import type { AssistantActionResult } from "@/lib/assistant-types";
import { AnswerView } from "./answer-view";
import { cn } from "@/lib/utils";

const suggestions = [
  "Pasar mana yang harga cabai rawit tertinggi?",
  "Bagaimana tren beras premium 30 hari terakhir?",
  "Bandingkan harga telur ayam antarwilayah.",
  "Komoditas apa yang naik paling besar minggu ini?",
  "Berapa estimasi harga bawang merah 7 hari ke depan?",
];

export function AssistantConsole({
  initialAnswer,
  initialQuestion,
  initialConversationId,
  isLoggedIn,
  readOnly = false,
}: {
  initialAnswer?: AssistantActionResult["answer"];
  initialQuestion?: string;
  initialConversationId?: string;
  isLoggedIn: boolean;
  readOnly?: boolean;
}) {
  const [state, formAction, pending] = useActionState<AssistantActionResult, FormData>(
    askAssistantAction,
    { answer: initialAnswer, conversationId: initialConversationId },
  );
  const [question, setQuestion] = useState(initialQuestion ?? "");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const answer = state.answer ?? initialAnswer;
  const conversationId = state.conversationId ?? initialConversationId ?? "";
  const activeQuestion = answer?.question ?? initialQuestion ?? "";
  const showSaved = state.saved;

  return (
    <div className="border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-lg bg-primary text-ivory">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-[12px] font-semibold tracking-tight">Analis MERCATO</p>
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted">Retrieval + komputasi backend</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.1em] text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Data tersambung
        </span>
      </div>

      <div className="space-y-5 px-5 py-5">
        {activeQuestion && (
          <div className="ml-auto max-w-[88%] rounded-2xl border border-line bg-canvas px-4 py-3">
            <p className="text-[12.5px] leading-relaxed">{activeQuestion}</p>
            {conversationId && (
              <p className="mt-1 text-[11px] uppercase tracking-[0.08em] text-muted">
                Melanjutkan percakapan · konteks komoditas/lokasi dipakai bila tidak disebut ulang
              </p>
            )}
          </div>
        )}

        {answer ? (
          <div className="max-w-full">
            <AnswerView answer={answer} />
            {showSaved && (
              <p className="mt-3 text-[11px] text-muted">
                Pertanyaan dan jawaban disimpan di riwayat percakapan Anda.
              </p>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-line bg-canvas/50 p-5">
            <p className="text-[13px] font-medium">Tanyakan kondisi pasar dengan bahasa sehari-hari.</p>
            <p className="mt-2 max-w-lg text-[11.5px] leading-relaxed text-muted">
              Saya akan mencari komoditas dan periode yang Anda maksud, menghitung statistik dari
              observasi terverifikasi, lalu menjawab dengan sumber dan keterbatasan data. Saya tidak
              mengarang harga.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {suggestions.slice(0, 3).map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setQuestion(suggestion);
                    textareaRef.current?.focus();
                  }}
                  className="rounded-full border border-line-strong bg-surface px-3 py-1.5 text-left text-[12px] text-muted transition-colors hover:border-primary hover:text-fg"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        <form action={formAction} className="border-t border-line pt-4">
          <input type="hidden" name="conversation_id" value={conversationId} />
          <label htmlFor="assistant-question" className="label-xs">
            Pertanyaan baru
          </label>
          <div className="mt-2 flex items-end gap-2">
            <textarea
              ref={textareaRef}
              id="assistant-question"
              name="question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              rows={2}
              placeholder="Contoh: Bagaimana pergerakan harga tomat di Jawa Timur 90 hari terakhir?"
              className="field min-h-[52px] flex-1 resize-none py-2.5 text-[12.5px]"
              maxLength={400}
            />
            <button
              type="submit"
              disabled={pending || question.trim().length < 3}
              className="inline-flex h-[52px] shrink-0 items-center gap-1.5 rounded-full bg-primary px-5 text-[13px] font-semibold text-ivory transition-colors hover:bg-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
              {pending ? "Menghitung" : "Tanya"}
            </button>
          </div>
          {state.error && <p className="mt-2 text-[11px] text-danger">{state.error}</p>}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
            <span>Jawaban dihitung dari database MERCATO, bukan generasi bebas.</span>
            <span>{readOnly ? "Riwayat dinonaktifkan (demo)" : isLoggedIn ? "Riwayat aktif" : "Masuk untuk menyimpan riwayat"}</span>
          </div>
        </form>

        {!answer && (
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            {suggestions.slice(3).map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  setQuestion(suggestion);
                  textareaRef.current?.focus();
                }}
                className={cn(
                  "rounded-full border border-line px-3 py-1.5 text-left text-[12px] text-muted",
                  "transition-colors hover:border-primary hover:text-fg",
                )}
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
