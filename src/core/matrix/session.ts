import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { decryptJson, encryptJson } from "../storage/secureStore";

export interface MatrixSession {
  baseUrl: string;
  userId: string;
  accessToken: string;
  deviceId: string;
}

type StoredSession = MatrixSession | { payload: string };

interface SessionSchema extends DBSchema {
  session: { key: string; value: StoredSession };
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
  await database.put(
    "session",
    { payload: await encryptJson(session) },
    "current",
  );
}

export async function loadSession(): Promise<MatrixSession | null> {
  const database = await db();
  const stored = await database.get("session", "current");
  if (!stored) return null;
  if ("payload" in stored) return decryptJson<MatrixSession>(stored.payload);

  // Migrate a pre-encryption session written by v0.1.0.
  await saveSession(stored);
  return stored;
}

export async function clearSession(): Promise<void> {
  const database = await db();
  await database.delete("session", "current");
}
