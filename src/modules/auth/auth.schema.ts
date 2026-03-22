import { Type, type Static } from "@sinclair/typebox";

export const AppleAuthBody = Type.Object({
  identityToken: Type.String(),
  displayName: Type.Optional(Type.String()),
});
export type AppleAuthBody = Static<typeof AppleAuthBody>;

export const RefreshBody = Type.Object({
  refreshToken: Type.String(),
});
export type RefreshBody = Static<typeof RefreshBody>;

export const SignupBody = Type.Object({
  email: Type.String({ format: "email" }),
  password: Type.String({ minLength: 8 }),
  displayName: Type.String({ minLength: 1 }),
});
export type SignupBody = Static<typeof SignupBody>;

export const LoginBody = Type.Object({
  email: Type.String({ format: "email" }),
  password: Type.String(),
});
export type LoginBody = Static<typeof LoginBody>;

export const AuthResponse = Type.Object({
  accessToken: Type.String(),
  refreshToken: Type.String(),
  user: Type.Object({
    id: Type.String(),
    displayName: Type.String(),
    email: Type.Union([Type.String(), Type.Null()]),
    avatarUrl: Type.Union([Type.String(), Type.Null()]),
  }),
});
