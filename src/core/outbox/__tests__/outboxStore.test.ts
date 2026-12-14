import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { OutboxStore } from "../outboxStore";

let store: OutboxStore;

beforeEach(() => {
  store = new OutboxStore(`outbox-test-${crypto.randomUUID()}`);
});

afterEach(async () => {
  await store.close();
});

describe("OutboxStore", () => {
  it("persists a queued message", async () => {
    await store.enqueue({
      id: "m1",
      conversationId: "family",
      body: "Reached home.",
      createdAt: "2026-12-13T10:00:00.000Z",
    });

    const items = await store.list();
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: "m1",
      body: "Reached home.",
      state: "pending",
      attempts: 0,
    });
  });

  it("is idempotent for the same message id", async () => {
    await store.enqueue({
      id: "m1",
      conversationId: "family",
      body: "First body",
      createdAt: "2026-12-13T10:00:00.000Z",
    });
    await store.enqueue({
      id: "m1",
      conversationId: "family",
      body: "Duplicate body",
      createdAt: "2026-12-13T10:01:00.000Z",
    });

    const items = await store.list();
    expect(items).toHaveLength(1);
    expect(items[0].body).toBe("First body");
  });

  it("records a failed attempt without losing the message", async () => {
    await store.enqueue({
      id: "m1",
      conversationId: "family",
      body: "Queued",
      createdAt: "2026-12-13T10:00:00.000Z",
    });

    await store.markAttempt("m1", "failed", "No connection");

    const [item] = await store.list();
    expect(item.state).toBe("failed");
    expect(item.attempts).toBe(1);
    expect(item.lastError).toBe("No connection");
  });

  it("returns queued messages in creation order", async () => {
    await store.enqueue({
      id: "later",
      conversationId: "family",
      body: "Later",
      createdAt: "2026-12-13T10:05:00.000Z",
    });
    await store.enqueue({
      id: "earlier",
      conversationId: "family",
      body: "Earlier",
      createdAt: "2026-12-13T10:00:00.000Z",
    });

    expect((await store.list()).map((item) => item.id)).toEqual([
      "earlier",
      "later",
    ]);
  });

  it("removes a delivered message", async () => {
    await store.enqueue({
      id: "m1",
      conversationId: "family",
      body: "Done",
      createdAt: "2026-12-13T10:00:00.000Z",
    });
    await store.remove("m1");
    expect(await store.list()).toEqual([]);
  });
});
