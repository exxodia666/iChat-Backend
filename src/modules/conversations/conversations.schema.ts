import { Type, type Static } from "@sinclair/typebox";

export const CreateConversationBody = Type.Object({
  type: Type.Union([Type.Literal("direct"), Type.Literal("group")]),
  name: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
  participantIds: Type.Array(Type.String(), { minItems: 1 }),
});
export type CreateConversationBody = Static<typeof CreateConversationBody>;

export const UpdateConversationBody = Type.Object({
  name: Type.String({ minLength: 1, maxLength: 100 }),
});
export type UpdateConversationBody = Static<typeof UpdateConversationBody>;

export const AddParticipantBody = Type.Object({
  userId: Type.String(),
});
export type AddParticipantBody = Static<typeof AddParticipantBody>;

export const ConversationResponse = Type.Object({
  id: Type.String(),
  type: Type.String(),
  name: Type.Union([Type.String(), Type.Null()]),
  createdBy: Type.Union([Type.String(), Type.Null()]),
  createdAt: Type.String(),
  updatedAt: Type.String(),
  participants: Type.Array(
    Type.Object({
      userId: Type.String(),
      displayName: Type.String(),
      role: Type.String(),
    })
  ),
  lastMessage: Type.Optional(
    Type.Union([
      Type.Object({
        content: Type.String(),
        senderId: Type.String(),
        createdAt: Type.String(),
      }),
      Type.Null(),
    ])
  ),
  unreadCount: Type.Optional(Type.Number()),
});

export const ConversationListResponse = Type.Array(ConversationResponse);
