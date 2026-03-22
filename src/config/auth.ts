import { env } from "./env.js";

export const jwtConfig = {
  secret: env.JWT_SECRET,
  sign: { expiresIn: "15m" },
} as const;

export const refreshConfig = {
  secret: env.JWT_REFRESH_SECRET,
  sign: { expiresIn: "30d" },
} as const;

export const appleConfig = {
  clientId: env.APPLE_CLIENT_ID,
} as const;
