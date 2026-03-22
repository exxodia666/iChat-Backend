import { eq, and, lt, desc } from "drizzle-orm";
import { db } from "../../config/database.js";
import { messages, participants, users } from "../../db/schema/index.js";
import { forbidden } from "../../utils/errors.js";
import { buildPaginationResponse } from "../../utils/pagination.js";

export async function getMessages(
  conversationId: string,
  userId: string,
  cursor?: string,
  limit = 20
) {
  // Verify membership
  const [membership] = await db
    .select()
    .from(participants)
    .where(
      and(eq(participants.conversationId, conversationId), eq(participants.userId, userId))
    );

  if (!membership) throw forbidden("Not a participant of this conversation");

  const conditions = [eq(messages.conversationId, conversationId)];
  if (cursor) {
    conditions.push(lt(messages.createdAt, new Date(cursor)));
  }

  const rows = await db
    .select({
      id: messages.id,
      conversationId: messages.conversationId,
      senderId: messages.senderId,
      senderName: users.displayName,
      content: messages.content,
      type: messages.type,
      replyToId: messages.replyToId,
      createdAt: messages.createdAt,
      editedAt: messages.editedAt,
    })
    .from(messages)
    .innerJoin(users, eq(messages.senderId, users.id))
    .where(and(...conditions))
    .orderBy(desc(messages.createdAt))
    .limit(limit + 1);

  const serialized = rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    editedAt: r.editedAt?.toISOString() ?? null,
  }));

  return buildPaginationResponse(serialized, limit, (item) => item.createdAt);
}
