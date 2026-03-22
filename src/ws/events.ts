// Client → Server
export type ClientEvent =
  | { type: "send_message"; conversationId: string; content: string; replyToId?: string }
  | { type: "typing_start"; conversationId: string }
  | { type: "mark_read"; conversationId: string; timestamp: string };

// Server → Client
export type ServerEvent =
  | {
      type: "new_message";
      id: string;
      conversationId: string;
      sender: { id: string; displayName: string };
      content: string;
      createdAt: string;
    }
  | { type: "typing"; conversationId: string; userId: string }
  | { type: "read_receipt"; conversationId: string; userId: string; timestamp: string }
  | { type: "user_online"; userId: string }
  | { type: "user_offline"; userId: string }
  | { type: "error"; message: string };
