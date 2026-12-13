import { openDB, type DBSchema, type IDBPDatabase } from "idb";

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

interface OutboxSchema extends DBSchema {
  outbox: {
    key: string;
    value: OutboxItem;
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
      ...input,
      state: "pending",
      attempts: 0,
    });
  }

  async list(): Promise<OutboxItem[]> {
    const database = await this.db;
    return database.getAllFromIndex("outbox", "by-created");
  }

  async markAttempt(
    id: string,
    state: OutboxState,
    lastError?: string,
  ): Promise<void> {
    const database = await this.db;
    const item = await database.get("outbox", id);
    if (!item) return;

    await database.put("outbox", {
      ...item,
      state,
      attempts: item.attempts + 1,
      lastError,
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
