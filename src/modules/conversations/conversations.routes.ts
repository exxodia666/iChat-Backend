import { FastifyInstance } from "fastify";
import {
  CreateConversationBody,
  UpdateConversationBody,
  AddParticipantBody,
  ConversationResponse,
  ConversationListResponse,
} from "./conversations.schema.js";
import {
  createConversation,
  listConversations,
  getConversation,
  updateConversation,
  addParticipant,
  removeParticipant,
} from "./conversations.service.js";
import { handleError } from "../../utils/errors.js";

export default async function conversationsRoutes(fastify: FastifyInstance) {
  fastify.addHook("onRequest", fastify.authenticate);

  fastify.get(
    "/conversations",
    { schema: { response: { 200: ConversationListResponse } } },
    async (request, reply) => {
      try {
        return await listConversations(request.user.sub);
      } catch (error) {
        return handleError(error, reply);
      }
    }
  );

  fastify.post(
    "/conversations",
    { schema: { body: CreateConversationBody, response: { 201: ConversationResponse } } },
    async (request, reply) => {
      try {
        const conv = await createConversation(request.user.sub, request.body as CreateConversationBody);
        const full = await getConversation(conv.id, request.user.sub);
        return reply.status(201).send(full);
      } catch (error) {
        return handleError(error, reply);
      }
    }
  );

  fastify.get(
    "/conversations/:id",
    { schema: { response: { 200: ConversationResponse } } },
    async (request, reply) => {
      try {
        const { id } = request.params as { id: string };
        return await getConversation(id, request.user.sub);
      } catch (error) {
        return handleError(error, reply);
      }
    }
  );

  fastify.patch(
    "/conversations/:id",
    { schema: { body: UpdateConversationBody } },
    async (request, reply) => {
      try {
        const { id } = request.params as { id: string };
        const { name } = request.body as { name: string };
        const conv = await updateConversation(id, request.user.sub, name);
        return { id: conv.id, name: conv.name };
      } catch (error) {
        return handleError(error, reply);
      }
    }
  );

  fastify.post(
    "/conversations/:id/participants",
    { schema: { body: AddParticipantBody } },
    async (request, reply) => {
      try {
        const { id } = request.params as { id: string };
        const { userId } = request.body as { userId: string };
        await addParticipant(id, request.user.sub, userId);
        return reply.status(201).send({ ok: true });
      } catch (error) {
        return handleError(error, reply);
      }
    }
  );

  fastify.delete(
    "/conversations/:id/participants/:userId",
    async (request, reply) => {
      try {
        const { id, userId } = request.params as { id: string; userId: string };
        await removeParticipant(id, request.user.sub, userId);
        return reply.status(204).send();
      } catch (error) {
        return handleError(error, reply);
      }
    }
  );
}
