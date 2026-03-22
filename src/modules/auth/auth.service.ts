import appleSignin from "apple-signin-auth";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "../../config/database.js";
import { users } from "../../db/schema/index.js";
import { appleConfig } from "../../config/auth.js";
import { unauthorized, badRequest } from "../../utils/errors.js";

export async function verifyAppleToken(identityToken: string) {
  try {
    const payload = await appleSignin.verifyIdToken(identityToken, {
      audience: appleConfig.clientId,
      ignoreExpiration: false,
    });
    return payload;
  } catch {
    throw unauthorized("Invalid Apple identity token");
  }
}

export async function upsertUser(appleUserId: string, email?: string, displayName?: string) {
  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.appleUserId, appleUserId));

  if (existing) {
    return existing;
  }

  const [newUser] = await db
    .insert(users)
    .values({
      appleUserId,
      email: email ?? null,
      displayName: displayName ?? "User",
    })
    .returning();

  return newUser;
}

export async function signupWithEmail(email: string, password: string, displayName: string) {
  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.email, email));

  if (existing) {
    throw badRequest("Email already in use");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const [newUser] = await db
    .insert(users)
    .values({
      email,
      displayName,
      passwordHash,
    })
    .returning();

  return newUser;
}

export async function loginWithEmail(email: string, password: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email));

  if (!user || !user.passwordHash) {
    throw unauthorized("Invalid email or password");
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw unauthorized("Invalid email or password");
  }

  return user;
}
