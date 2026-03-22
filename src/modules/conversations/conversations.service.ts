import { eq, and, desc, sql, gt, inArray } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "../../config/database.js";
import { conversations, participants, messages, users } from "../../db/schema/index.js";
import { notFound, badRequest, forbidden } from "../../utils/errors.js";
import type { CreateConversationBody } from "./conversations.schema.js";

export async function createConversation(creatorId: string, data: CreateConversationBody) {
  if (data.type === "direct" && data.participantIds.length !== 1) {
    throw badRequest("Direct conversations must have exactly one other participant");
  }

  const id = nanoid(12);
  const [conversation] = await db
    .insert(conversations)
    .values({
      id,
      type: data.type,
      name: data.name ?? null,
      createdBy: creatorId,
    })
    .returning();

  const allParticipantIds = [creatorId, ...data.participantIds];
  const uniqueIds = [...new Set(allParticipantIds)];

  await db.insert(participants).values(
    uniqueIds.map((userId) => ({
      conversationId: id,
      userId,
      role: userId === creatorId ? ("admin" as const) : ("member" as const),
    }))
  );

  return conversation;
}

export async function listConversations(userId: string) {
  // Get all conversation IDs the user is part of
  const userConversations = await db
    .select({
      conversationId: participants.conversationId,
      lastReadAt: participants.lastReadAt,
    })
    .from(participants)
    .where(eq(participants.userId, userId));

  if (userConversations.length === 0) return [];

  const convIds = userConversations.map((c) => c.conversationId);
  const lastReadMap = new Map(
    userConversations.map((c) => [c.conversationId, c.lastReadAt])
  );

  // Batch: fetch all conversations, participants, last messages, and unread counts
  const [convRows, allParticipants, lastMessages, unreadCounts] = await Promise.all([
    db.select().from(conversations).where(inArray(conversations.id, convIds)),

    db
      .select({
        conversationId: participants.conversationId,
        userId: participants.userId,
        displayName: users.displayName,
        role: participants.role,
      })
      .from(participants)
      .innerJoin(users, eq(participants.userId, users.id))
      .where(inArray(participants.conversationId, convIds)),

    db
      .select({
        conversationId: messages.conversationId,
        content: messages.content,
        senderId: messages.senderId,
        createdAt: messages.createdAt,
      })
      .from(messages)
      .where(
        and(
          inArray(messages.conversationId, convIds),
          sql`(${messages.conversationId}, ${messages.createdAt}) IN (
            SELECT ${messages.conversationId}, MAX(${messages.createdAt})
            FROM ${messages}
            WHERE ${messages.conversationId} IN ${convIds}
            GROUP BY ${messages.conversationId}
          )`
        )
      ),

    db
      .select({
        conversationId: messages.conversationId,
        count: sql<number>`count(*)::int`,
      })
      .from(messages)
      .innerJoin(
        participants,
        and(
          eq(participants.conversationId, messages.conversationId),
          eq(participants.userId, userId)
        )
      )
      .where(
        and(
          inArray(messages.conversationId, convIds),
          gt(messages.createdAt, participants.lastReadAt)
        )
      )
      .groupBy(messages.conversationId),
  ]);

  // Index results by conversationId
  const participantsByConv = new Map<string, typeof allParticipants>();
  for (const p of allParticipants) {
    let list = participantsByConv.get(p.conversationId);
    if (!list) {
      list = [];
      participantsByConv.set(p.conversationId, list);
    }
    list.push(p);
  }

  const lastMessageByConv = new Map(
    lastMessages.map((m) => [m.conversationId, m])
  );

  const unreadByConv = new Map(
    unreadCounts.map((u) => [u.conversationId, u.count])
  );

  return convRows.map((conv) => {
    const lastMessage = lastMessageByConv.get(conv.id);
    return {
      id: conv.id,
      type: conv.type,
      name: conv.name,
      createdBy: conv.createdBy,
      createdAt: conv.createdAt.toISOString(),
      updatedAt: conv.updatedAt.toISOString(),
      participants: participantsByConv.get(conv.id) ?? [],
      lastMessage: lastMessage
        ? { content: lastMessage.content, senderId: lastMessage.senderId, createdAt: lastMessage.createdAt.toISOString() }
        : null,
      unreadCount: unreadByConv.get(conv.id) ?? 0,
    };
  });
}

export async function getConversation(conversationId: string, userId: string) {
  const [membership] = await db
    .select()
    .from(participants)
    .where(
      and(eq(participants.conversationId, conversationId), eq(participants.userId, userId))
    );

  if (!membership) throw forbidden("Not a participant of this conversation");

  const [conv] = await db.select().from(conversations).where(eq(conversations.id, conversationId));
  if (!conv) throw notFound("Conversation not found");

  const convParticipants = await db
    .select({
      userId: participants.userId,
      displayName: users.displayName,
      role: participants.role,
    })
    .from(participants)
    .innerJoin(users, eq(participants.userId, users.id))
    .where(eq(participants.conversationId, conversationId));

  return {
    id: conv.id,
    type: conv.type,
    name: conv.name,
    createdBy: conv.createdBy,
    createdAt: conv.createdAt.toISOString(),
    updatedAt: conv.updatedAt.toISOString(),
    participants: convParticipants,
  };
}

export async function updateConversation(conversationId: string, userId: string, name: string) {
  const [membership] = await db
    .select()
    .from(participants)
    .where(
      and(eq(participants.conversationId, conversationId), eq(participants.userId, userId))
    );

  if (!membership) throw forbidden("Not a participant of this conversation");

  const [conv] = await db
    .update(conversations)
    .set({ name, updatedAt: new Date() })
    .where(eq(conversations.id, conversationId))
    .returning();

  if (!conv) throw notFound("Conversation not found");
  return conv;
}

export async function addParticipant(conversationId: string, requesterId: string, newUserId: string) {
  const [membership] = await db
    .select()
    .from(participants)
    .where(
      and(eq(participants.conversationId, conversationId), eq(participants.userId, requesterId))
    );

  if (!membership) throw forbidden("Not a participant of this conversation");

  await db.insert(participants).values({
    conversationId,
    userId: newUserId,
    role: "member",
  });
}

export async function removeParticipant(conversationId: string, requesterId: string, targetUserId: string) {
  // Allow self-removal (leaving) or admin removal
  if (requesterId !== targetUserId) {
    const [membership] = await db
      .select()
      .from(participants)
      .where(
        and(eq(participants.conversationId, conversationId), eq(participants.userId, requesterId))
      );

    if (!membership || membership.role !== "admin") {
      throw forbidden("Only admins can remove other participants");
    }
  }

  await db
    .delete(participants)
    .where(
      and(eq(participants.conversationId, conversationId), eq(participants.userId, targetUserId))
    );
}
