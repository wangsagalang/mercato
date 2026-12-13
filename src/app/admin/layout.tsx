import { requireModerator } from "@/lib/auth";
import { getSubmissionStats } from "@/lib/queries";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireModerator();
  const stats = getSubmissionStats();

  return (
    <AdminShell
      user={{ full_name: user.full_name, email: user.email, role: user.role }}
      pending={stats.pending}
    >
      {children}
    </AdminShell>
  );
}
