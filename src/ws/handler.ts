import { WebSocket } from "ws";
import { FastifyInstance } from "fastify";
import { eq, and } from "drizzle-orm";
import type { ClientEvent } from "./events.js";
import {
  addConnection,
  removeConnection,
  joinRoom,
  broadcastToRoom,
  sendToUser,
  getOnlineUserIds,
} from "./rooms.js";
import { db } from "../config/database.js";
import { messages, participants, users } from "../db/schema/index.js";

export function handleConnection(socket: WebSocket, userId: string, _fastify: FastifyInstance) {
  addConnection(userId, socket);

  // Join all conversation rooms the user is a participant of
  loadUserRooms(userId);

  // Notify others this user is online
  broadcastOnlineStatus(userId, true);

  socket.on("message", async (raw) => {
    try {
      const event: ClientEvent = JSON.parse(raw.toString());
      await handleEvent(event, userId);
    } catch {
      sendToUser(userId, { type: "error", message: "Invalid message format" });
    }
  });

  socket.on("close", () => {
    removeConnection(userId);
    broadcastOnlineStatus(userId, false);
  });
}

async function loadUserRooms(userId: string) {
  const rows = await db
    .select({ conversationId: participants.conversationId })
    .from(participants)
    .where(eq(participants.userId, userId));

  for (const row of rows) {
    joinRoom(row.conversationId, userId);
  }
}

function broadcastOnlineStatus(userId: string, online: boolean) {
  const event = online
    ? ({ type: "user_online" as const, userId })
    : ({ type: "user_offline" as const, userId });

  for (const onlineUserId of getOnlineUserIds()) {
    if (onlineUserId !== userId) {
      sendToUser(onlineUserId, event);
    }
  }
}

async function handleEvent(event: ClientEvent, userId: string) {
  switch (event.type) {
    case "send_message": {
      const [userResult, messageResult] = await Promise.all([
        db
          .select({ id: users.id, displayName: users.displayName })
          .from(users)
          .where(eq(users.id, userId)),
        db
          .insert(messages)
          .values({
            conversationId: event.conversationId,
            senderId: userId,
            content: event.content,
            replyToId: event.replyToId,
          })
          .returning(),
      ]);

      const [user] = userResult;
      const [message] = messageResult;

      if (!user) return;

      const newMessageEvent = {
        type: "new_message" as const,
        id: message.id,
        conversationId: event.conversationId,
        sender: { id: user.id, displayName: user.displayName },
        content: event.content,
        createdAt: message.createdAt.toISOString(),
      };

      // Send confirmation to sender (to replace optimistic message)
      sendToUser(userId, newMessageEvent);
      // Broadcast to other participants
      broadcastToRoom(event.conversationId, newMessageEvent, userId);
      break;
    }

    case "typing_start": {
      broadcastToRoom(
        event.conversationId,
        { type: "typing", conversationId: event.conversationId, userId },
        userId
      );
      break;
    }

    case "mark_read": {
      await db
        .update(participants)
        .set({ lastReadAt: new Date(event.timestamp) })
        .where(
          and(
            eq(participants.conversationId, event.conversationId),
            eq(participants.userId, userId)
          )
        );

      broadcastToRoom(
        event.conversationId,
        {
          type: "read_receipt",
          conversationId: event.conversationId,
          userId,
          timestamp: event.timestamp,
        },
        userId
      );
      break;
    }
  }
}
