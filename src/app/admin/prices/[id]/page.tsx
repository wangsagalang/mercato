import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { Badge } from "@/components/ui/badge";
import { ObservationDeleteForm, ObservationEditForm } from "@/components/admin/observation-forms";
import { requireAdmin } from "@/lib/auth";
import { getObservationById } from "@/lib/queries";
import { formatDate, formatDateTime, formatIDR } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — Edit Harga" };

export default async function EditObservationPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const observation = getObservationById(id);
  if (!observation) notFound();

  return (
    <>
      <AdminHeader
        eyebrow="Data management"
        title="Edit observasi harga"
        description={`${observation.commodity_name} di ${observation.market_name}, ${observation.region_name}.`}
        actions={
          <Link href="/admin/prices" className="inline-flex h-9 items-center gap-1.5 border border-line-strong px-3.5 text-[11.5px] font-medium hover:border-primary">
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <ObservationEditForm
            observation={{
              id: observation.id,
              commodity_name: observation.commodity_name,
              market_name: observation.market_name,
              unit_symbol: observation.unit_symbol,
              price: observation.price,
              observation_date: observation.observation_date,
            }}
          />
          <div className="mt-4 border border-line bg-surface">
            <div className="border-b border-line px-5 py-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Nilai saat ini</p>
            </div>
            <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3">
              {[
                { label: "Harga", value: `${formatIDR(observation.price)} / ${observation.unit_symbol}` },
                { label: "Tanggal observasi", value: formatDate(observation.observation_date) },
                { label: "Dikumpulkan", value: formatDateTime(observation.collected_at) },
                { label: "Sumber", value: observation.source_name },
                { label: "Tipe sumber", value: observation.source_type },
                { label: "Verifikasi", value: observation.verification_status },
              ].map((item) => (
                <div key={item.label} className="bg-surface px-4 py-3">
                  <p className="text-[11px] uppercase tracking-[0.1em] text-muted">{item.label}</p>
                  <p className="mt-1 text-[11px] font-medium">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="min-w-0 space-y-4 lg:col-span-4">
          <div className="border border-line bg-surface">
            <div className="border-b border-line px-5 py-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Metadata</p>
              <h2 className="mt-1 text-[13px] font-semibold">Jejak data</h2>
            </div>
            <div className="space-y-3 p-5 text-[11.5px]">
              <div>
                <p className="text-muted">ID observasi</p>
                <p className="mt-0.5 break-all font-mono text-[11px]">{observation.id}</p>
              </div>
              <div>
                <p className="text-muted">Referensi sumber</p>
                <p className="mt-0.5 leading-relaxed">{observation.source_reference ?? "—"}</p>
              </div>
              <div>
                <p className="text-muted">Status verifikasi</p>
                <div className="mt-1"><Badge tone={observation.verification_status === "verified" ? "forest" : "clay"}>{observation.verification_status}</Badge></div>
              </div>
            </div>
          </div>

          <ObservationDeleteForm id={observation.id} />

          <div className="border border-line bg-lime-soft/40 p-4">
            <p className="text-[11px] leading-relaxed text-muted">
              Standar operasional: perubahan harga harus berdasarkan verifikasi ulang sumber atau
              koreksi kesalahan input. Jangan mengubah data untuk menyesuaikan dengan ekspektasi.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
