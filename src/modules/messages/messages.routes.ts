import { FastifyInstance } from "fastify";
import { MessagesQuery, MessagesListResponse } from "./messages.schema.js";
import { getMessages } from "./messages.service.js";
import { handleError } from "../../utils/errors.js";

export default async function messagesRoutes(fastify: FastifyInstance) {
  fastify.addHook("onRequest", fastify.authenticate);

  fastify.get(
    "/conversations/:id/messages",
    { schema: { querystring: MessagesQuery, response: { 200: MessagesListResponse } } },
    async (request, reply) => {
      try {
        const { id } = request.params as { id: string };
        const { cursor, limit } = request.query as { cursor?: string; limit?: number };
        return await getMessages(id, request.user.sub, cursor, limit ?? 20);
      } catch (error) {
        return handleError(error, reply);
      }
    }
  );
}
