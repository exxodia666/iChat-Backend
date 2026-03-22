import { Type, type Static } from "@sinclair/typebox";

export const UserResponse = Type.Object({
  id: Type.String(),
  displayName: Type.String(),
  email: Type.Union([Type.String(), Type.Null()]),
  avatarUrl: Type.Union([Type.String(), Type.Null()]),
  createdAt: Type.String(),
});

export const UpdateUserBody = Type.Object({
  displayName: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
  avatarUrl: Type.Optional(Type.Union([Type.String(), Type.Null()])),
  pushToken: Type.Optional(Type.Union([Type.String(), Type.Null()])),
});
export type UpdateUserBody = Static<typeof UpdateUserBody>;

export const SearchQuery = Type.Object({
  q: Type.String({ minLength: 1 }),
});
export type SearchQuery = Static<typeof SearchQuery>;
