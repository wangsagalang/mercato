import Link from "next/link";
import { ArrowUpRight, Database, Lock, MessageSquareText, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { AssistantConsole } from "@/components/assistant/console";
import { DemoNotice } from "@/components/demo-notice";
import { getCurrentUser } from "@/lib/auth";
import { readOnlyMode } from "@/lib/config";
import { getConversation, getConversations } from "@/lib/queries";
import { answerQuestion } from "@/lib/assistant";
import type { AssistantAnswer } from "@/lib/assistant-types";
import { relativeDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Asisten Pasar",
  description: "Tanyakan kondisi pasar dalam bahasa sehari-hari. Jawaban dihitung dari data MERCATO.",
};

function parseStoredAnswer(raw: string | null): AssistantAnswer | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as AssistantAnswer;
    if (typeof parsed.summary !== "string" || !Array.isArray(parsed.analysis)) return null;
    return {
      ...parsed,
      findings: Array.isArray(parsed.findings) ? parsed.findings : [],
      limitations: Array.isArray(parsed.limitations) ? parsed.limitations : [],
      sources: Array.isArray(parsed.sources) ? parsed.sources : [],
    };
  } catch {
    return null;
  }
}

const steps = [
  { title: "Intent", copy: "Mengenali komoditas, lokasi, periode, dan jenis analisis." },
  { title: "Query", copy: "Hanya menjalankan tool backend yang telah ditentukan." },
  { title: "Hitung", copy: "Statistik dihitung di server dari observasi terverifikasi." },
  { title: "Jawab", copy: "Penjelasan disusun dengan temuan, sumber, dan batasan." },
];

export default async function AssistantPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const questionParam = typeof params.q === "string" ? params.q : "";
  const conversationParam = typeof params.conversation === "string" ? params.conversation : "";
  const user = await getCurrentUser();
  const readOnly = readOnlyMode();

  let initialAnswer: AssistantAnswer | undefined;
  let initialQuestion: string | undefined;
  let initialConversationId: string | undefined;

  if (conversationParam && user) {
    const record = getConversation(conversationParam, user.id);
    if (record) {
      initialConversationId = record.conversation.id;
      const assistantMessages = record.messages.filter((message) => message.role === "assistant");
      const lastAssistant = assistantMessages[assistantMessages.length - 1];
      const lastUser = [...record.messages].reverse().find((message) => message.role === "user");
      initialAnswer = parseStoredAnswer(lastAssistant?.source_references ?? null) ?? undefined;
      initialQuestion = lastUser?.content ?? record.conversation.title;
    }
  }

  if (!initialAnswer && questionParam) {
    initialQuestion = questionParam.slice(0, 400);
    initialAnswer = answerQuestion(initialQuestion);
  }

  const conversations = user ? getConversations(user.id, 8) : [];

  return (
    <>
      <PageHeader
        eyebrow="Asisten pasar"
        title="Tanya pasar. Dapat jawaban yang bisa ditelusuri."
        description="Asisten ini menghubungkan pertanyaan bahasa alami dengan tool pencarian dan perhitungan di backend MERCATO. Ia tidak memiliki akses bebas ke database dan tidak menyusun angka sendiri."
        meta={
          <>
            <span className="inline-flex items-center gap-1.5"><Database className="h-3 w-3" /> Tool-based retrieval</span>
            <span className="text-line-strong">·</span>
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3 w-3" /> Sitasi sumber</span>
            <span className="text-line-strong">·</span>
            <span className="inline-flex items-center gap-1.5"><Lock className="h-3 w-3" /> Tanpa generasi harga</span>
          </>
        }
        aside={<DemoNotice compact className="max-w-sm" />}
      />

      <div className="container-page grid gap-8 py-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <AssistantConsole
            initialAnswer={initialAnswer}
            initialQuestion={initialQuestion}
            initialConversationId={initialConversationId}
            isLoggedIn={Boolean(user)}
            readOnly={readOnly}
          />

          <div className="mt-4 grid gap-4 border border-line bg-surface p-5 sm:grid-cols-3">
            {[
              { title: "Sumber wajib", copy: "Setiap jawaban menyertakan sumber dan tanggal observasi." },
              { title: "Angka dari backend", copy: "Rata-rata, selisih, dan tren dihitung server — bukan oleh model bahasa." },
              { title: "Menolak saat kosong", copy: "Jika data tidak tersedia, asisten menyatakannya secara eksplisit." },
            ].map((item) => (
              <div key={item.title}>
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-accent">{item.title}</p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{item.copy}</p>
              </div>
            ))}
          </div>
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <div className="border border-line bg-surface">
            <div className="border-b border-line px-5 py-4">
              <p className="label-xs">Alur</p>
              <h2 className="mt-1 text-[15px] font-semibold tracking-tight">Bagaimana jawaban dibentuk</h2>
            </div>
            <div className="divide-y divide-line">
              {steps.map((step, index) => (
                <div key={step.title} className="flex gap-3 px-5 py-3">
                  <span className="tnum mt-0.5 text-[11px] text-accent">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <p className="text-[11.5px] font-medium">{step.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{step.copy}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <div className="flex items-center gap-2">
                <MessageSquareText className="h-3.5 w-3.5 text-accent" />
                <p className="text-[11.5px] font-semibold">Riwayat percakapan</p>
              </div>
              {user && <Badge tone="outline">{conversations.length}</Badge>}
            </div>
            {readOnly ? (
              <div className="px-5 py-5">
                <p className="text-[11px] leading-relaxed text-muted">
                  Mode demo read-only: riwayat percakapan tidak disimpan. Pertanyaan tetap dihitung
                  dari dataset yang sama.
                </p>
              </div>
            ) : user ? (
              <div className="divide-y divide-line">
                {conversations.map((conversation) => (
                  <Link
                    key={conversation.id}
                    href={`/assistant?conversation=${conversation.id}`}
                    className={`block px-5 py-3 transition-colors hover:bg-primary/[0.03] ${
                      initialConversationId === conversation.id ? "border-l-2 border-lime bg-primary/[0.03]" : ""
                    }`}
                  >
                    <p className="line-clamp-2 text-[11px] font-medium leading-snug">{conversation.title}</p>
                    <p className="mt-1 text-[11px] uppercase tracking-[0.08em] text-muted">
                      {relativeDate(conversation.updated_at)} · {conversation.message_count} pesan
                    </p>
                  </Link>
                ))}
                {conversations.length === 0 && (
                  <p className="px-5 py-6 text-[11px] leading-relaxed text-muted">
                    Belum ada riwayat. Ajukan pertanyaan pertama Anda — percakapan akan disimpan di akun ini.
                  </p>
                )}
              </div>
            ) : (
              <div className="px-5 py-5">
                <p className="text-[11px] leading-relaxed text-muted">
                  Masuk untuk menyimpan riwayat pertanyaan dan jawaban. MERCATO tidak menyimpan data
                  pribadi di dalam prompt.
                </p>
                <Link href="/login?next=%2Fassistant" className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline">
                  Masuk ke akun <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            )}
          </div>

          <div className="border border-line bg-surface p-5">
            <p className="label-xs">Batasan keras</p>
            <ul className="mt-2.5 space-y-2 text-[11.5px] leading-relaxed text-muted">
              <li>· Tidak mengarang harga atau sumber data.</li>
              <li>· Tidak membuat prediksi tanpa data historis minimum.</li>
              <li>· Tidak mengeksekusi SQL bebas dari pertanyaan pengguna.</li>
              <li>· Tidak memberikan rekomendasi jual/beli.</li>
              <li>· Tidak menyimpulkan kualitas komoditas dari harga saja.</li>
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
