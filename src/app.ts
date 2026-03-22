import Fastify from "fastify";
import cors from "@fastify/cors";
import authPlugin from "./plugins/auth.js";
import websocketPlugin from "./plugins/websocket.js";
import authRoutes from "./modules/auth/auth.routes.js";
import usersRoutes from "./modules/users/users.routes.js";
import conversationsRoutes from "./modules/conversations/conversations.routes.js";
import messagesRoutes from "./modules/messages/messages.routes.js";

export async function buildApp() {
  const app = Fastify({
    logger: {
      level: process.env.NODE_ENV === "production" ? "info" : "debug",
    },
  });

  // Plugins
  await app.register(cors, { origin: true });
  await app.register(authPlugin);
  await app.register(websocketPlugin);

  // Health check
  app.get("/health", async () => ({ status: "ok" }));

  // Routes
  await app.register(authRoutes);
  await app.register(usersRoutes);
  await app.register(conversationsRoutes);
  await app.register(messagesRoutes);

  return app;
}
