import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { randomBytes, randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { getDb } from "./db";
import { sha256 } from "./password";
import type { User } from "./types";

const COOKIE_NAME = "mercato_session";
const SESSION_DAYS = 30;

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(new Date().toISOString());
  db.prepare(
    "INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?,?,?,?,?)",
  ).run(randomUUID(), userId, sha256(token), expires.toISOString(), new Date().toISOString());

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export const getCurrentUser = cache(async (): Promise<User | null> => {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const row = getDb()
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.role, u.avatar_url, u.created_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ? AND s.expires_at > ? AND u.is_active = 1`,
    )
    .get(sha256(token), new Date().toISOString()) as User | undefined;

  return row ?? null;
});

export async function requireUser(next = "/dashboard"): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Fadmin");
  if (user.role !== "admin") redirect("/dashboard?error=forbidden");
  return user;
}

export async function requireModerator(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Fadmin%2Fmoderation");
  if (user.role !== "admin" && user.role !== "moderator") redirect("/dashboard?error=forbidden");
  return user;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) {
    getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256(token));
  }
  store.delete(COOKIE_NAME);
}
