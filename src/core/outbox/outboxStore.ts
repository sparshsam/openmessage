import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { decryptJson, encryptJson } from "../storage/secureStore";

export type OutboxState = "pending" | "failed";

export interface OutboxItem {
  id: string;
  conversationId: string;
  body: string;
  createdAt: string;
  state: OutboxState;
  attempts: number;
  lastError?: string;
}

export interface EnqueueInput {
  id: string;
  conversationId: string;
  body: string;
  createdAt: string;
}

interface StoredOutbox {
  id: string;
  createdAt: string;
  payload: string;
}

type OutboxValue = OutboxItem | StoredOutbox;

interface OutboxSchema extends DBSchema {
  outbox: {
    key: string;
    value: OutboxValue;
    indexes: { "by-created": string };
  };
}

export class OutboxStore {
  private readonly db: Promise<IDBPDatabase<OutboxSchema>>;

  constructor(dbName = "openmessage-outbox") {
    this.db = openDB<OutboxSchema>(dbName, 1, {
      upgrade(database) {
        const store = database.createObjectStore("outbox", { keyPath: "id" });
        store.createIndex("by-created", "createdAt");
      },
    });
  }

  async enqueue(input: EnqueueInput): Promise<void> {
    const database = await this.db;
    const existing = await database.get("outbox", input.id);
    if (existing) return;

    await database.add("outbox", {
      id: input.id,
      createdAt: input.createdAt,
      payload: await encryptJson({
        ...input,
        state: "pending",
        attempts: 0,
      } satisfies OutboxItem),
    });
  }

  async list(): Promise<OutboxItem[]> {
    const database = await this.db;
    const stored = await database.getAllFromIndex("outbox", "by-created");
    return Promise.all(
      stored.map(async (value) => {
        if ("payload" in value) return decryptJson<OutboxItem>(value.payload);
        await database.put("outbox", {
          id: value.id,
          createdAt: value.createdAt,
          payload: await encryptJson(value),
        });
        return value;
      }),
    );
  }

  async markAttempt(
    id: string,
    state: OutboxState,
    lastError?: string,
  ): Promise<void> {
    const database = await this.db;
    const value = await database.get("outbox", id);
    if (!value) return;
    const item =
      "payload" in value ? await decryptJson<OutboxItem>(value.payload) : value;

    await database.put("outbox", {
      id: item.id,
      createdAt: item.createdAt,
      payload: await encryptJson({
        ...item,
        state,
        attempts: item.attempts + 1,
        lastError,
      } satisfies OutboxItem),
    });
  }

  async remove(id: string): Promise<void> {
    const database = await this.db;
    await database.delete("outbox", id);
  }

  async clear(): Promise<void> {
    const database = await this.db;
    await database.clear("outbox");
  }

  async close(): Promise<void> {
    const database = await this.db;
    database.close();
  }
}
