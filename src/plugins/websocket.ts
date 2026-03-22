import fp from "fastify-plugin";
import ws from "@fastify/websocket";
import { FastifyInstance } from "fastify";
import { handleConnection } from "../ws/handler.js";

export default fp(async (fastify: FastifyInstance) => {
  await fastify.register(ws);

  fastify.get("/ws", { websocket: true }, (socket, request) => {
    const token = (request.query as Record<string, string>).token;
    if (!token) {
      socket.close(4001, "Missing token");
      return;
    }

    try {
      const payload = fastify.jwt.verify<{ sub: string }>(token);
      handleConnection(socket, payload.sub, fastify);
    } catch {
      socket.close(4001, "Invalid token");
    }
  });
});
