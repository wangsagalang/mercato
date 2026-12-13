"use server";

import { randomUUID } from "node:crypto";
import { getDb } from "../db";
import { getCurrentUser } from "../auth";
import { answerQuestion } from "../assistant";
import { logAudit } from "../audit";
import type { AssistantActionResult, AssistantContext } from "../assistant-types";

export async function askAssistantAction(
  _prev: AssistantActionResult,
  formData: FormData,
): Promise<AssistantActionResult> {
  const question = String(formData.get("question") ?? "").trim();
  const conversationIdInput = String(formData.get("conversation_id") ?? "").trim();

  if (question.length < 3) {
    return { error: "Tuliskan pertanyaan minimal 3 karakter." };
  }
  if (question.length > 400) {
    return { error: "Pertanyaan maksimal 400 karakter." };
  }

  const user = await getCurrentUser();

  let conversationId: string | undefined;
  let saved = false;
  let previousContext: AssistantContext | undefined;

  if (user && conversationIdInput) {
    const previous = getDb()
      .prepare(
        `SELECT m.source_references
           FROM ai_messages m
           JOIN ai_conversations c ON c.id = m.conversation_id
          WHERE m.conversation_id = ? AND m.role = 'assistant' AND c.user_id = ?
          ORDER BY m.created_at DESC LIMIT 1`,
      )
      .get(conversationIdInput, user.id) as { source_references: string | null } | undefined;
    if (previous?.source_references) {
      try {
        const parsed = JSON.parse(previous.source_references) as { context?: AssistantContext };
        previousContext = parsed.context;
      } catch {
        previousContext = undefined;
      }
    }
  }

  const answer = answerQuestion(question, previousContext);

  if (user) {
    const db = getDb();
    const now = new Date().toISOString();
    const existing = conversationIdInput
      ? (db
          .prepare("SELECT id FROM ai_conversations WHERE id = ? AND user_id = ?")
          .get(conversationIdInput, user.id) as { id: string } | undefined)
      : undefined;

    conversationId = existing?.id;
    if (!conversationId) {
      conversationId = randomUUID();
      db.prepare(
        "INSERT INTO ai_conversations (id, user_id, title, created_at, updated_at) VALUES (?,?,?,?,?)",
      ).run(conversationId, user.id, question.slice(0, 90), now, now);
    } else {
      db.prepare("UPDATE ai_conversations SET updated_at = ? WHERE id = ?").run(now, conversationId);
    }

    const insertMessage = db.prepare(
      "INSERT INTO ai_messages (id, conversation_id, role, content, source_references, created_at) VALUES (?,?,?,?,?,?)",
    );
    insertMessage.run(
      randomUUID(),
      conversationId,
      "user",
      question,
      JSON.stringify(answer.sources),
      now,
    );
    insertMessage.run(
      randomUUID(),
      conversationId,
      "assistant",
      answer.summary,
      JSON.stringify(answer),
      new Date(Date.now() + 1).toISOString(),
    );

    logAudit({
      actorId: user.id,
      action: "ai.question",
      entityType: "ai_conversation",
      entityId: conversationId,
      newValues: { intent: answer.intent, commodity: answer.commodity?.slug, answerable: answer.answerable },
    });
    saved = true;
  }

  return { answer, conversationId, saved };
}
