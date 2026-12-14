import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Message } from "../messaging/types";
import { decryptJson, encryptJson } from "../storage/secureStore";

interface StoredMessage {
  id: string;
  conversationId: string;
  timestamp: string;
  payload: string;
}

type TimelineValue = Message | StoredMessage;

interface TimelineSchema extends DBSchema {
  messages: {
    key: string;
    value: TimelineValue;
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
    const encrypted = await Promise.all(
      messages.map(async (message) => ({
        id: message.id,
        conversationId: message.conversationId,
        timestamp: message.timestamp,
        payload: await encryptJson(message),
      })),
    );
    const transaction = database.transaction("messages", "readwrite");
    await Promise.all(encrypted.map((value) => transaction.store.put(value)));
    await transaction.done;
  }

  async list(conversationId: string, limit = 50): Promise<Message[]> {
    const database = await this.db;
    const stored = await database.getAllFromIndex(
      "messages",
      "by-conversation",
      conversationId,
    );
    const messages = await Promise.all(
      stored.map(async (value) => {
        if ("payload" in value) return decryptJson<Message>(value.payload);
        // Migrate a pre-encryption timeline row in place.
        await database.put("messages", {
          id: value.id,
          conversationId: value.conversationId,
          timestamp: value.timestamp,
          payload: await encryptJson(value),
        });
        return value;
      }),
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
