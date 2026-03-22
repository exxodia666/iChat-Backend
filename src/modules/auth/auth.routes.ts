import { FastifyInstance } from "fastify";
import { Type } from "@sinclair/typebox";
import { AppleAuthBody, RefreshBody, SignupBody, LoginBody, AuthResponse } from "./auth.schema.js";
import { verifyAppleToken, upsertUser, signupWithEmail, loginWithEmail } from "./auth.service.js";
import { refreshConfig } from "../../config/auth.js";
import { unauthorized, handleError } from "../../utils/errors.js";

export default async function authRoutes(fastify: FastifyInstance) {
  fastify.post(
    "/auth/apple",
    {
      schema: {
        body: AppleAuthBody,
        response: { 200: AuthResponse },
      },
    },
    async (request, reply) => {
      try {
        const { identityToken, displayName } = request.body as { identityToken: string; displayName?: string };
        const applePayload = await verifyAppleToken(identityToken);
        const user = await upsertUser(applePayload.sub, applePayload.email, displayName);

        const accessToken = fastify.jwt.sign({ sub: user.id });
        const refreshToken = fastify.jwt.sign(
          { sub: user.id, type: "refresh" },
          { expiresIn: "30d", key: refreshConfig.secret }
        );

        return {
          accessToken,
          refreshToken,
          user: {
            id: user.id,
            displayName: user.displayName,
            email: user.email,
            avatarUrl: user.avatarUrl,
          },
        };
      } catch (error) {
        return handleError(error, reply);
      }
    }
  );

  fastify.post(
    "/auth/refresh",
    {
      schema: {
        body: RefreshBody,
        response: {
          200: Type.Object({
            accessToken: Type.String(),
            refreshToken: Type.String(),
          }),
        },
      },
    },
    async (request, reply) => {
      try {
        const { refreshToken } = request.body as { refreshToken: string };

        let payload: { sub: string; type?: string };
        try {
          payload = fastify.jwt.verify(refreshToken, { key: refreshConfig.secret });
        } catch {
          throw unauthorized("Invalid refresh token");
        }

        if (payload.type !== "refresh") {
          throw unauthorized("Invalid token type");
        }

        const accessToken = fastify.jwt.sign({ sub: payload.sub });
        const newRefreshToken = fastify.jwt.sign(
          { sub: payload.sub, type: "refresh" },
          { expiresIn: "30d", key: refreshConfig.secret }
        );

        return { accessToken, refreshToken: newRefreshToken };
      } catch (error) {
        return handleError(error, reply);
      }
    }
  );

  fastify.post(
    "/auth/signup",
    {
      schema: {
        body: SignupBody,
        response: { 201: AuthResponse },
      },
    },
    async (request, reply) => {
      try {
        const { email, password, displayName } = request.body as {
          email: string;
          password: string;
          displayName: string;
        };
        const user = await signupWithEmail(email, password, displayName);

        const accessToken = fastify.jwt.sign({ sub: user.id });
        const refreshToken = fastify.jwt.sign(
          { sub: user.id, type: "refresh" },
          { expiresIn: "30d", key: refreshConfig.secret }
        );

        return reply.status(201).send({
          accessToken,
          refreshToken,
          user: {
            id: user.id,
            displayName: user.displayName,
            email: user.email,
            avatarUrl: user.avatarUrl,
          },
        });
      } catch (error) {
        return handleError(error, reply);
      }
    }
  );

  fastify.post(
    "/auth/login",
    {
      schema: {
        body: LoginBody,
        response: { 200: AuthResponse },
      },
    },
    async (request, reply) => {
      try {
        const { email, password } = request.body as {
          email: string;
          password: string;
        };
        const user = await loginWithEmail(email, password);

        const accessToken = fastify.jwt.sign({ sub: user.id });
        const refreshToken = fastify.jwt.sign(
          { sub: user.id, type: "refresh" },
          { expiresIn: "30d", key: refreshConfig.secret }
        );

        return {
          accessToken,
          refreshToken,
          user: {
            id: user.id,
            displayName: user.displayName,
            email: user.email,
            avatarUrl: user.avatarUrl,
          },
        };
      } catch (error) {
        return handleError(error, reply);
      }
    }
  );
}
