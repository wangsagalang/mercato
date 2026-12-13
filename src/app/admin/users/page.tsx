import { AdminHeader } from "@/components/admin/admin-header";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import { updateUserRoleAction, toggleUserActiveAction } from "@/lib/actions/admin";
import { getUsers } from "@/lib/queries";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — Pengguna" };

const roles = [
  { value: "user", label: "User" },
  { value: "contributor", label: "Contributor" },
  { value: "moderator", label: "Moderator" },
  { value: "admin", label: "Admin" },
];

const roleMatrix = [
  { role: "Guest", access: "Data publik, tanpa watchlist atau laporan." },
  { role: "User", access: "Watchlist, notifikasi, dan pengiriman laporan harga." },
  { role: "Contributor", access: "Hak kontribusi tambahan sesuai kebijakan platform." },
  { role: "Moderator", access: "Meninjau dan memutuskan laporan komunitas." },
  { role: "Admin", access: "Master data, harga, sumber, pengguna, pipeline." },
];

const roleTone: Record<string, "forest" | "lime" | "slate" | "clay"> = {
  admin: "forest",
  moderator: "lime",
  contributor: "slate",
  user: "slate",
};

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const users = getUsers();

  return (
    <>
      <AdminHeader
        eyebrow="Access control"
        title="Pengguna & role"
        description="RBAC diterapkan di server. Perubahan role dicatat pada audit log; Anda tidak dapat menurunkan role akun sendiri."
      />

      {params.ok === "role" && (
        <div className="mb-5 border border-primary/25 bg-lime-soft px-4 py-3 text-[11.5px] text-accent">
          Role pengguna diperbarui.
        </div>
      )}
      {params.ok === "status" && (
        <div className="mb-5 border border-primary/25 bg-lime-soft px-4 py-3 text-[11.5px] text-accent">
          Status akun diperbarui. Akun nonaktif tidak dapat masuk dan seluruh sesinya dicabut.
        </div>
      )}
      {typeof params.error === "string" && (
        <div className="mb-5 border border-danger/30 bg-danger-soft px-4 py-3 text-[11.5px] text-danger">
          {decodeURIComponent(params.error)}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <div className="overflow-x-auto border border-line bg-surface">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-canvas/50">
                  {["Pengguna", "Role", "Status", "Terdaftar", "Aksi"].map((header) => (
                    <th key={header} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted first:pl-5">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-line/70 text-[11px] last:border-b-0">
                    <td className="px-4 py-3 pl-5">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-primary-soft text-[11px] font-semibold text-accent">
                          {user.full_name.split(" ").slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                        </span>
                        <div>
                          <p className="font-medium">
                            {user.full_name}
                            {user.id === admin.id && <span className="ml-2 text-[11px] uppercase tracking-[0.08em] text-muted">(Anda)</span>}
                          </p>
                          <p className="text-[11px] text-muted">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={roleTone[user.role] ?? "slate"}>{user.role}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <Badge tone={user.is_active === 0 ? "clay" : "forest"}>
                          {user.is_active === 0 ? "Nonaktif" : "Aktif"}
                        </Badge>
                        {user.id !== admin.id && (
                          <form action={toggleUserActiveAction}>
                            <input type="hidden" name="user_id" value={user.id} />
                            <button type="submit" className="text-[11px] font-medium text-muted hover:text-danger hover:underline">
                              {user.is_active === 0 ? "Aktifkan" : "Nonaktifkan"}
                            </button>
                          </form>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-muted">{formatDate(user.created_at)}</td>
                    <td className="px-4 py-3">
                      <form action={updateUserRoleAction} className="flex items-center gap-1.5">
                        <input type="hidden" name="user_id" value={user.id} />
                        <select name="role" defaultValue={user.role} className="field h-7 w-[108px] py-0 text-[11px]">
                          {roles.map((role) => (
                            <option key={role.value} value={role.value}>{role.label}</option>
                          ))}
                        </select>
                        <button type="submit" className="h-7 border border-line px-2 text-[11px] font-medium hover:border-primary hover:text-accent">
                          Simpan
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            {users.length} akun terdaftar. Validasi role dilakukan pada server action, bukan hanya di
            antarmuka.
          </p>
        </div>

        <aside className="min-w-0 lg:col-span-4">
          <div className="border border-line bg-surface">
            <div className="border-b border-line px-5 py-3.5">
              <p className="label-xs">Matriks akses</p>
              <h2 className="mt-1 text-[13.5px] font-semibold">Batasan role</h2>
            </div>
            <div className="divide-y divide-line">
              {roleMatrix.map((row) => (
                <div key={row.role} className="px-5 py-2.5">
                  <p className="text-[11.5px] font-semibold">{row.role}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{row.access}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4 border border-line bg-lime-soft/40 p-4 text-[11px] leading-relaxed text-muted">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">Catatan keamanan</p>
            Supabase Auth direncanakan pada fase produksi. Versi demo memakai session cookie
            HttpOnly + hash scrypt dengan validasi izin di setiap server action.
          </div>
        </aside>
      </div>
    </>
  );
}
