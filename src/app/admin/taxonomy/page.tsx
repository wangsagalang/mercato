import { AdminHeader } from "@/components/admin/admin-header";
import { CategoryCreateForm, UnitCreateForm } from "@/components/admin/taxonomy-forms";
import { requireAdmin } from "@/lib/auth";
import { updateCategoryAction, updateUnitAction } from "@/lib/actions/taxonomy";
import { getAllCommoditiesAdmin, getCategories, getUnits } from "@/lib/queries";
import { formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — Kategori & Satuan" };

export default async function TaxonomyPage() {
  await requireAdmin();
  const categories = getCategories();
  const units = getUnits();
  const commodities = getAllCommoditiesAdmin();

  return (
    <>
      <AdminHeader
        eyebrow="Master data"
        title="Kategori & satuan"
        description="Kategori dan satuan dipakai lintas komoditas. Perubahan nama kategori ikut memperbarui slug; satuan yang sudah dipakai tidak dapat dihapus."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <div className="border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Kategori</p>
                <h2 className="mt-1 text-[14px] font-semibold">Sembilan kategori saat ini</h2>
              </div>
              <span className="tnum text-[11px] text-muted">{categories.length}</span>
            </div>
            <div className="divide-y divide-line">
              {categories.map((category) => {
                const count = commodities.filter((item) => item.category_id === category.id).length;
                return (
                  <form key={category.id} action={updateCategoryAction} className="px-5 py-3">
                    <input type="hidden" name="id" value={category.id} />
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="tnum text-[11px] text-muted">{formatNumber(count)} komoditas</span>
                          <span className="font-mono text-[11px] text-muted">/{category.slug}</span>
                        </div>
                        <input
                          name="name"
                          defaultValue={category.name}
                          className="field mt-1.5 h-8 w-full py-0 text-[11.5px]"
                          required
                        />
                        <input
                          name="description"
                          defaultValue={category.description ?? ""}
                          placeholder="Deskripsi"
                          className="field mt-1.5 h-8 w-full py-0 text-[11.5px]"
                        />
                      </div>
                      <button type="submit" className="mt-6 h-7 shrink-0 border border-line px-2 text-[11px] font-medium hover:border-primary hover:text-accent">
                        Simpan
                      </button>
                    </div>
                  </form>
                );
              })}
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-5">
          <CategoryCreateForm />
          <div className="border border-line bg-lime-soft/40 p-4 text-[11px] leading-relaxed text-muted">
            Mengganti nama kategori akan membuat slug baru. Tautan lama ke filter kategori tidak
            dialihkan otomatis pada versi ini.
          </div>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <div className="border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Satuan</p>
                <h2 className="mt-1 text-[14px] font-semibold">Satuan harga</h2>
              </div>
              <span className="tnum text-[11px] text-muted">{units.length}</span>
            </div>
            <div className="divide-y divide-line">
              {units.map((unit) => (
                <form key={unit.id} action={updateUnitAction} className="px-5 py-3">
                  <input type="hidden" name="id" value={unit.id} />
                  <div className="flex items-start gap-3">
                    <div className="grid min-w-0 flex-1 grid-cols-[1fr_80px] gap-2">
                      <input name="name" defaultValue={unit.name} className="field h-8 py-0 text-[11px]" required />
                      <input name="symbol" defaultValue={unit.symbol} className="field h-8 py-0 text-[11px]" required />
                      <input name="conversion_group" defaultValue={(unit as { conversion_group?: string }).conversion_group ?? ""} placeholder="grup" className="field h-8 py-0 text-[11px]" />
                      <input name="description" defaultValue={(unit as { description?: string }).description ?? ""} placeholder="deskripsi" className="field h-8 py-0 text-[11px]" />
                    </div>
                    <button type="submit" className="mt-1 h-7 shrink-0 border border-line px-2 text-[11px] font-medium hover:border-primary hover:text-accent">
                      Simpan
                    </button>
                  </div>
                </form>
              ))}
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-5">
          <UnitCreateForm />
          <div className="border border-line bg-surface p-4 text-[11px] leading-relaxed text-muted">
            Konversi antarunit hanya dilakukan bila berada dalam grup yang sama dan hubungannya valid.
            Versi ini membandingkan harga hanya pada satuan identik.
          </div>
        </div>
      </div>
    </>
  );
}
