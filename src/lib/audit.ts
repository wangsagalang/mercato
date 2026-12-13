import "server-only";
import { randomUUID } from "node:crypto";
import { getDb } from "./db";

export function logAudit(input: {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  oldValues?: unknown;
  newValues?: unknown;
}): void {
  getDb()
    .prepare(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, old_values, new_values, created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
    )
    .run(
      randomUUID(),
      input.actorId,
      input.action,
      input.entityType,
      input.entityId ?? null,
      input.oldValues === undefined ? null : JSON.stringify(input.oldValues),
      input.newValues === undefined ? null : JSON.stringify(input.newValues),
      new Date().toISOString(),
    );
}
