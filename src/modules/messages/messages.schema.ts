import { Type } from "@sinclair/typebox";
import { PaginationQuery } from "../../utils/pagination.js";

export const MessagesQuery = PaginationQuery;

export const MessageResponse = Type.Object({
  id: Type.String(),
  conversationId: Type.String(),
  senderId: Type.String(),
  senderName: Type.String(),
  content: Type.String(),
  type: Type.String(),
  replyToId: Type.Union([Type.String(), Type.Null()]),
  createdAt: Type.String(),
  editedAt: Type.Union([Type.String(), Type.Null()]),
});

export const MessagesListResponse = Type.Object({
  data: Type.Array(MessageResponse),
  nextCursor: Type.Optional(Type.Union([Type.String(), Type.Null()])),
  hasMore: Type.Boolean(),
});
