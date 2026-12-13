"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "../db";
import { getCurrentUser, createSession, destroySession } from "../auth";
import { hashPasswordAsync, verifyPasswordAsync } from "../password";
import { passwordSchema as passwordRule } from "../validation";
import { logAudit } from "../audit";
import { assertSameOrigin } from "../security";
import type { ActionState } from "../action-state";

export async function updateProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertSameOrigin();
  const user = await getCurrentUser();
  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

  const parsed = z
    .object({
      full_name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(80, "Nama maksimal 80 karakter."),
    })
    .safeParse({ full_name: formData.get("full_name") });

  if (!parsed.success) return { error: parsed.error.issues[0].message };

  getDb()
    .prepare("UPDATE users SET full_name = ?, updated_at = ? WHERE id = ?")
    .run(parsed.data.full_name, new Date().toISOString(), user.id);

  logAudit({
    actorId: user.id,
    action: "user.profile_update",
    entityType: "user",
    entityId: user.id,
    oldValues: { full_name: user.full_name },
    newValues: { full_name: parsed.data.full_name },
  });

  revalidatePath("/settings");
  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return { ok: true, message: "Nama profil diperbarui." };
}

const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Kata sandi saat ini wajib diisi."),
    new_password: passwordRule,
    confirm_password: z.string(),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Konfirmasi kata sandi tidak sama.",
    path: ["confirm_password"],
  });

export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertSameOrigin();
  const user = await getCurrentUser();
  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

  const parsed = changePasswordSchema.safeParse({
    current_password: formData.get("current_password"),
    new_password: formData.get("new_password"),
    confirm_password: formData.get("confirm_password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const db = getDb();
  const record = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(user.id) as
    | { password_hash: string }
    | undefined;
  if (!record || !(await verifyPasswordAsync(parsed.data.current_password, record.password_hash))) {
    return { error: "Kata sandi saat ini tidak sesuai." };
  }
  if (parsed.data.current_password === parsed.data.new_password) {
    return { error: "Kata sandi baru harus berbeda dari kata sandi saat ini." };
  }

  db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(
    await hashPasswordAsync(parsed.data.new_password),
    new Date().toISOString(),
    user.id,
  );
  // Invalidate every existing session, then issue a fresh one for this device.
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
  await createSession(user.id);

  logAudit({
    actorId: user.id,
    action: "user.password_change",
    entityType: "user",
    entityId: user.id,
  });

  return { ok: true, message: "Kata sandi diperbarui. Semua sesi lain telah dikeluarkan." };
}

export async function logoutAllSessionsAction(): Promise<void> {
  await assertSameOrigin();
  const user = await getCurrentUser();
  if (user) {
    getDb().prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
    logAudit({ actorId: user.id, action: "user.logout_all", entityType: "user", entityId: user.id });
  }
  await destroySession();
  redirect("/login?loggedout=1");
}
