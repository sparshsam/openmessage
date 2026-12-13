import { openDB, type DBSchema, type IDBPDatabase } from "idb";

export interface MatrixSession {
  baseUrl: string;
  userId: string;
  accessToken: string;
  deviceId: string;
}

interface SessionSchema extends DBSchema {
  session: { key: string; value: MatrixSession };
}

let dbPromise: Promise<IDBPDatabase<SessionSchema>> | null = null;

function db(): Promise<IDBPDatabase<SessionSchema>> {
  dbPromise ??= openDB<SessionSchema>("openmessage-matrix", 1, {
    upgrade(database) {
      database.createObjectStore("session");
    },
  });
  return dbPromise;
}

export async function saveSession(session: MatrixSession): Promise<void> {
  const database = await db();
  await database.put("session", session, "current");
}

export async function loadSession(): Promise<MatrixSession | null> {
  const database = await db();
  return (await database.get("session", "current")) ?? null;
}

export async function clearSession(): Promise<void> {
  const database = await db();
  await database.delete("session", "current");
}
