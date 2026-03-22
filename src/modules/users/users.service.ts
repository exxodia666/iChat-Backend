import { eq, ilike, or } from "drizzle-orm";
import { db } from "../../config/database.js";
import { users } from "../../db/schema/index.js";
import { notFound } from "../../utils/errors.js";
import type { UpdateUserBody } from "./users.schema.js";

export async function getUserById(id: string) {
  const [user] = await db.select().from(users).where(eq(users.id, id));
  if (!user) throw notFound("User not found");
  return user;
}

export async function updateUser(id: string, data: UpdateUserBody) {
  const [user] = await db
    .update(users)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(users.id, id))
    .returning();
  if (!user) throw notFound("User not found");
  return user;
}

export async function searchUsers(query: string) {
  const escaped = query.replace(/[%_\\]/g, "\\$&");
  const pattern = `%${escaped}%`;
  return db
    .select({
      id: users.id,
      displayName: users.displayName,
      email: users.email,
      avatarUrl: users.avatarUrl,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(or(ilike(users.displayName, pattern), ilike(users.email, pattern)))
    .limit(20);
}
