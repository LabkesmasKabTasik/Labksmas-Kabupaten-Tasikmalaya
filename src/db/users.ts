import { db, isDatabaseConfigured } from './index.ts';
import { users } from './schema.ts';

interface InMemoryUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

const memoryUsers = new Map<string, InMemoryUser>();
let nextUserId = 1;

function getOrCreateMemoryUser(uid: string, email: string, displayName?: string): InMemoryUser {
  const existing = memoryUsers.get(uid);
  const now = new Date();
  if (existing) {
    existing.email = email;
    if (displayName) existing.displayName = displayName;
    existing.updatedAt = now;
    return existing;
  }
  const created: InMemoryUser = {
    id: nextUserId++,
    uid,
    email,
    displayName: displayName || null,
    createdAt: now,
    updatedAt: now,
  };
  memoryUsers.set(uid, created);
  return created;
}

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  if (!isDatabaseConfigured) {
    return getOrCreateMemoryUser(uid, email, displayName);
  }
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName || null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          ...(displayName ? { displayName } : {}),
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.warn('Database query failed in getOrCreateUser — falling back to in-memory store:', error);
    return getOrCreateMemoryUser(uid, email, displayName);
  }
}

