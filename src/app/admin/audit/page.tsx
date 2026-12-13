import { AdminHeader } from "@/components/admin/admin-header";
import { requireAdmin } from "@/lib/auth";
import { getAuditLogs } from "@/lib/queries";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — Audit Log" };

function pretty(value: string | null) {
  if (!value) return "—";
  try {
    return JSON.stringify(JSON.parse(value), null, 1);
  } catch {
    return value;
  }
}

export default async function AuditPage() {
  await requireAdmin();
  const logs = getAuditLogs(200);

  return (
    <>
      <AdminHeader
        eyebrow="System monitoring"
        title="Audit log"
        description="Jejak tindakan penting: perubahan harga, moderasi, role, impor, dan pengelolaan master data. Nilai lama dan baru disimpan sebagai JSON."
      />

      <div className="overflow-x-auto border border-line bg-surface">
        <table className="w-full min-w-[900px] border-collapse text-left">
          <thead>
            <tr className="border-b border-line bg-canvas/50">
              {["Waktu", "Aktor", "Aksi", "Entitas", "Detail perubahan"].map((header) => (
                <th key={header} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted first:pl-5">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-b border-line/70 align-top text-[11.5px] last:border-b-0">
                <td className="whitespace-nowrap px-4 py-2.5 pl-5 text-[11px] text-muted">{formatDateTime(log.created_at)}</td>
                <td className="px-4 py-2.5">{log.actor_name ?? "sistem"}</td>
                <td className="px-4 py-2.5 font-mono text-[11px]">{log.action}</td>
                <td className="px-4 py-2.5 text-muted">
                  {log.entity_type}
                  {log.entity_id && <span className="block truncate font-mono text-[11px] text-muted/70">{log.entity_id}</span>}
                </td>
                <td className="max-w-[420px] px-4 py-2.5">
                  <details>
                    <summary className="cursor-pointer text-[11px] text-accent">Lihat nilai</summary>
                    <div className="mt-1 space-y-1">
                      <pre className="max-h-40 overflow-auto border border-line bg-canvas/50 p-2 font-mono text-[11px] leading-relaxed">{pretty(log.old_values)}</pre>
                      <pre className="max-h-40 overflow-auto border border-line bg-lime-soft/30 p-2 font-mono text-[11px] leading-relaxed">{pretty(log.new_values)}</pre>
                    </div>
                  </details>
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-[11px] text-muted">
                  Belum ada aktivitas tercatat.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[11px] text-muted">Menampilkan {logs.length} entri terbaru (maksimum 200).</p>
    </>
  );
}
