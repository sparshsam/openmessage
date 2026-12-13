import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Message } from "../messaging/types";

interface TimelineSchema extends DBSchema {
  messages: {
    key: string;
    value: Message;
    indexes: { "by-conversation": string };
  };
}

export class TimelineStore {
  private readonly db: Promise<IDBPDatabase<TimelineSchema>>;

  constructor(dbName = "openmessage-timeline") {
    this.db = openDB<TimelineSchema>(dbName, 1, {
      upgrade(database) {
        const store = database.createObjectStore("messages", {
          keyPath: "id",
        });
        store.createIndex("by-conversation", "conversationId");
      },
    });
  }

  async putMany(messages: Message[]): Promise<void> {
    const database = await this.db;
    const transaction = database.transaction("messages", "readwrite");
    await Promise.all(messages.map((message) => transaction.store.put(message)));
    await transaction.done;
  }

  async list(conversationId: string, limit = 50): Promise<Message[]> {
    const database = await this.db;
    const messages = await database.getAllFromIndex(
      "messages",
      "by-conversation",
      conversationId,
    );

    return messages
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
      .slice(-limit);
  }

  async clear(): Promise<void> {
    const database = await this.db;
    await database.clear("messages");
  }

  async close(): Promise<void> {
    const database = await this.db;
    database.close();
  }
}
