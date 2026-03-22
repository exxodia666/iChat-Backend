import { pgTable, uuid, text, timestamp, index } from "drizzle-orm/pg-core";
import { conversations } from "./conversations.js";
import { users } from "./users.js";

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: text("conversation_id")
      .references(() => conversations.id)
      .notNull(),
    senderId: uuid("sender_id")
      .references(() => users.id)
      .notNull(),
    content: text("content").notNull(),
    type: text("type", { enum: ["text", "image", "system"] }).default("text").notNull(),
    replyToId: uuid("reply_to_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    editedAt: timestamp("edited_at", { withTimezone: true }),
  },
  (t) => [
    index("messages_conversation_created_idx").on(t.conversationId, t.createdAt),
  ]
);
