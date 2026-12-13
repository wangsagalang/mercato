"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "../db";
import { hashPassword, hashPasswordAsync, verifyPasswordAsync } from "../password";
import { passwordSchema } from "../validation";
import { createSession, destroySession, getCurrentUser } from "../auth";
import { logAudit } from "../audit";
import { assertSameOrigin, checkRateLimit, getClientIp, rateLimitMessage } from "../security";
import { safeRedirectPath } from "../redirects";
import type { AuthState } from "../action-state";
import type { User } from "../types";
import { randomUUID } from "node:crypto";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

const registerSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, "Nama minimal 2 karakter.")
      .max(80, "Nama maksimal 80 karakter."),
    email: z.string().trim().toLowerCase().email("Format email tidak valid."),
    password: passwordSchema,
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Konfirmasi kata sandi tidak sama.",
    path: ["confirm_password"],
  });

const DUMMY_HASH = hashPassword("mercato-dummy-password");

const WINDOW_MS = 10 * 60 * 1000;

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  await assertSameOrigin();
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0])] = issue.message;
    }
    return {
      fieldErrors,
      values: { email: String(formData.get("email") ?? "") },
    };
  }

  const { email, password } = parsed.data;
  const ip = await getClientIp();
  const perEmail = checkRateLimit(`login:email:${email}`, 8, WINDOW_MS);
  const perIp = checkRateLimit(`login:ip:${ip}`, 30, WINDOW_MS);
  if (!perEmail.ok || !perIp.ok) {
    return {
      error: rateLimitMessage(Math.max(perEmail.retryAfterSeconds, perIp.retryAfterSeconds)),
      values: { email },
    };
  }

  const user = getDb()
    .prepare("SELECT id, email, password_hash, is_active FROM users WHERE email = ?")
    .get(email) as
    | { id: string; email: string; password_hash: string; is_active: number }
    | undefined;

  if (!user || !(await verifyPasswordAsync(password, user.password_hash))) {
    if (!user) await verifyPasswordAsync(password, DUMMY_HASH);
    return {
      error: "Email atau kata sandi tidak sesuai.",
      values: { email },
    };
  }

  if (!user.is_active) {
    return { error: "Akun ini sedang dinonaktifkan. Hubungi administrator." };
  }

  getDb().prepare("DELETE FROM rate_limits WHERE key = ?").run(`login:email:${email}`);
  await createSession(user.id);
  redirect(safeRedirectPath(formData.get("next"), "/dashboard"));
}

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  await assertSameOrigin();
  const parsed = registerSchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirm_password: formData.get("confirm_password"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      fieldErrors,
      values: {
        full_name: String(formData.get("full_name") ?? ""),
        email: String(formData.get("email") ?? ""),
      },
    };
  }

  const { full_name, email, password } = parsed.data;
  const ip = await getClientIp();
  const throttle = checkRateLimit(`register:ip:${ip}`, 5, 60 * 60 * 1000);
  if (!throttle.ok) {
    return { error: rateLimitMessage(throttle.retryAfterSeconds) };
  }

  const db = getDb();
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) {
    return {
      error: "Tidak dapat mendaftar dengan email tersebut. Jika sudah punya akun, silakan masuk.",
      values: { full_name, email },
    };
  }

  const id = randomUUID();
  const now = new Date().toISOString();
  const passwordHash = await hashPasswordAsync(password);
  try {
    db.prepare(
      "INSERT INTO users (id, full_name, email, password_hash, role, avatar_url, is_active, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)",
    ).run(id, full_name, email, passwordHash, "user", null, 1, now, now);
  } catch (error) {
    if (String((error as Error).message).includes("UNIQUE constraint failed")) {
      return {
        error: "Tidak dapat mendaftar dengan email tersebut. Jika sudah punya akun, silakan masuk.",
        values: { full_name, email },
      };
    }
    throw error;
  }

  logAudit({
    actorId: id,
    action: "user.register",
    entityType: "user",
    entityId: id,
    newValues: { email, full_name },
  });

  await createSession(id);
  redirect("/dashboard?welcome=1");
}

export async function logoutAction(): Promise<void> {
  await assertSameOrigin();
  const user = await getCurrentUser();
  await destroySession();
  if (user) {
    logAudit({ actorId: user.id, action: "user.logout", entityType: "user", entityId: user.id });
  }
  redirect("/");
}
