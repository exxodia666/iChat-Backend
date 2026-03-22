import { FastifyInstance } from "fastify";
import { Type } from "@sinclair/typebox";
import { UserResponse, UpdateUserBody, SearchQuery } from "./users.schema.js";
import { getUserById, updateUser, searchUsers } from "./users.service.js";
import { handleError } from "../../utils/errors.js";

export default async function usersRoutes(fastify: FastifyInstance) {
  fastify.addHook("onRequest", fastify.authenticate);

  fastify.get(
    "/users/me",
    { schema: { response: { 200: UserResponse } } },
    async (request, reply) => {
      try {
        const user = await getUserById(request.user.sub);
        return {
          id: user.id,
          displayName: user.displayName,
          email: user.email,
          avatarUrl: user.avatarUrl,
          createdAt: user.createdAt.toISOString(),
        };
      } catch (error) {
        return handleError(error, reply);
      }
    }
  );

  fastify.patch(
    "/users/me",
    { schema: { body: UpdateUserBody, response: { 200: UserResponse } } },
    async (request, reply) => {
      try {
        const user = await updateUser(request.user.sub, request.body as UpdateUserBody);
        return {
          id: user.id,
          displayName: user.displayName,
          email: user.email,
          avatarUrl: user.avatarUrl,
          createdAt: user.createdAt.toISOString(),
        };
      } catch (error) {
        return handleError(error, reply);
      }
    }
  );

  fastify.get(
    "/users/search",
    { schema: { querystring: SearchQuery, response: { 200: Type.Array(UserResponse) } } },
    async (request, reply) => {
      try {
        const { q } = request.query as { q: string };
        const results = await searchUsers(q);
        return results.map((u) => ({
          ...u,
          createdAt: u.createdAt.toISOString(),
        }));
      } catch (error) {
        return handleError(error, reply);
      }
    }
  );
}
