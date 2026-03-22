import { WebSocket } from "ws";
import type { ServerEvent } from "./events.js";

// userId → socket
const connections = new Map<string, WebSocket>();
// conversationId → Set<userId>
const rooms = new Map<string, Set<string>>();

export function addConnection(userId: string, socket: WebSocket) {
  connections.set(userId, socket);
}

export function removeConnection(userId: string) {
  connections.delete(userId);
  for (const [conversationId, members] of rooms) {
    members.delete(userId);
    if (members.size === 0) {
      rooms.delete(conversationId);
    }
  }
}

export function joinRoom(conversationId: string, userId: string) {
  let room = rooms.get(conversationId);
  if (!room) {
    room = new Set();
    rooms.set(conversationId, room);
  }
  room.add(userId);
}

export function leaveRoom(conversationId: string, userId: string) {
  rooms.get(conversationId)?.delete(userId);
}

export function broadcastToRoom(conversationId: string, event: ServerEvent, excludeUserId?: string) {
  const room = rooms.get(conversationId);
  if (!room) return;

  const data = JSON.stringify(event);
  for (const userId of room) {
    if (userId === excludeUserId) continue;
    const socket = connections.get(userId);
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(data);
    }
  }
}

export function sendToUser(userId: string, event: ServerEvent) {
  const socket = connections.get(userId);
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(event));
  }
}

export function getOnlineUserIds(): string[] {
  return [...connections.keys()];
}

export function isUserOnline(userId: string): boolean {
  return connections.has(userId);
}
