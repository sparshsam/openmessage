import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { TimelineStore } from "../timelineStore";
import type { Message } from "../../messaging/types";

let store: TimelineStore;

function message(id: string, conversationId: string, timestamp: string): Message {
  return {
    id,
    conversationId,
    senderId: "mira",
    senderName: "Mira",
    body: `message ${id}`,
    timestamp,
    state: "read",
    mine: false,
    kind: "text",
    reactions: [],
  };
}

beforeEach(() => {
  store = new TimelineStore(`timeline-test-${crypto.randomUUID()}`);
});

afterEach(async () => {
  await store.close();
});

describe("TimelineStore", () => {
  it("keeps conversations separate", async () => {
    await store.putMany([
      message("a", "family", "2026-12-13T10:00:00.000Z"),
      message("b", "mira", "2026-12-13T10:01:00.000Z"),
    ]);

    expect((await store.list("family")).map((item) => item.id)).toEqual(["a"]);
    expect((await store.list("mira")).map((item) => item.id)).toEqual(["b"]);
  });

  it("returns the latest messages in chronological order", async () => {
    await store.putMany([
      message("one", "family", "2026-12-13T10:00:00.000Z"),
      message("two", "family", "2026-12-13T10:02:00.000Z"),
      message("three", "family", "2026-12-13T10:04:00.000Z"),
    ]);

    expect((await store.list("family", 2)).map((item) => item.id)).toEqual([
      "two",
      "three",
    ]);
  });

  it("is idempotent for an existing message id", async () => {
    await store.putMany([message("a", "family", "2026-12-13T10:00:00.000Z")]);
    await store.putMany([
      { ...message("a", "family", "2026-12-13T10:00:00.000Z"), body: "edited" },
    ]);

    const items = await store.list("family");
    expect(items).toHaveLength(1);
    expect(items[0].body).toBe("edited");
  });
});
