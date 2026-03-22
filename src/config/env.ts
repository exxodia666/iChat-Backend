import { Type, type Static } from "@sinclair/typebox";
import { Value } from "@sinclair/typebox/value";
import "dotenv/config";

const EnvSchema = Type.Object({
  DATABASE_URL: Type.String(),
  JWT_SECRET: Type.String(),
  JWT_REFRESH_SECRET: Type.String(),
  APPLE_CLIENT_ID: Type.String({ default: "com.yourapp.ichat" }),
  HOST: Type.String({ default: "0.0.0.0" }),
  PORT: Type.Number({ default: 3000 }),
  NODE_ENV: Type.Union(
    [Type.Literal("development"), Type.Literal("production"), Type.Literal("test")],
    { default: "development" }
  ),
});

export type Env = Static<typeof EnvSchema>;

function loadEnv(): Env {
  const raw = {
    DATABASE_URL: process.env.DATABASE_URL,
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
    APPLE_CLIENT_ID: process.env.APPLE_CLIENT_ID,
    HOST: process.env.HOST,
    PORT: process.env.PORT ? Number(process.env.PORT) : undefined,
    NODE_ENV: process.env.NODE_ENV,
  };

  const env = Value.Default(EnvSchema, raw) as Record<string, unknown>;
  const errors = [...Value.Errors(EnvSchema, env)];

  if (errors.length > 0) {
    const missing = errors.map((e) => `  ${e.path}: ${e.message}`).join("\n");
    throw new Error(`Invalid environment variables:\n${missing}`);
  }

  return Value.Cast(EnvSchema, env);
}

export const env = loadEnv();
