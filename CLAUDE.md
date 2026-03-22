# iChat Backend

## Stack
- **Runtime**: Node.js + TypeScript (ESM)
- **Framework**: Fastify 5
- **ORM**: Drizzle ORM with PostgreSQL (Neon)
- **WebSocket**: @fastify/websocket
- **Auth**: Apple Sign-In + JWT (access/refresh tokens)
- **Validation**: TypeBox
- **Package manager**: pnpm

## Commands
- `pnpm dev` — start dev server with hot reload (tsx watch)
- `pnpm build` — compile TypeScript
- `pnpm start` — run production build
- `pnpm db:generate` — generate Drizzle migrations
- `pnpm db:push` — push schema to database
- `pnpm db:studio` — open Drizzle Studio

## Project Structure
- `src/config/` — env validation, database connection, auth config
- `src/db/schema/` — Drizzle schema definitions (users, conversations, participants, messages)
- `src/modules/` — feature modules (auth, users, conversations, messages) each with routes/service/schema
- `src/ws/` — WebSocket handler, room management, event types
- `src/plugins/` — Fastify plugins (auth decorator, websocket setup)
- `src/utils/` — shared utilities (errors, pagination)

## Conventions
- All imports use `.js` extensions (ESM)
- Module pattern: `*.routes.ts` (endpoints), `*.service.ts` (business logic), `*.schema.ts` (TypeBox validation)
- Auth: JWT in Authorization header for REST, query param `?token=` for WebSocket
- Messages sent via WebSocket (real-time), loaded via REST (history with cursor pagination)
- Database IDs: UUID for users/messages, nanoid for conversations
