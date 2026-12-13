import { describe, expect, it } from "vitest";
import { dayKey, groupMessagesByDay, shouldShowSender } from "../grouping";
import type { Message } from "../types";

function message(
  id: string,
  timestamp: string,
  senderId = "mira",
): Message {
  return {
    id,
    conversationId: "family",
    senderId,
    senderName: senderId === "you" ? "You" : "Mira",
    body: `message ${id}`,
    timestamp,
    state: "read",
    mine: senderId === "you",
    kind: "text",
    reactions: [],
  };
}

describe("dayKey", () => {
  it("uses the local calendar day", () => {
    expect(dayKey("2026-12-13T23:30:00.000Z")).toBe("2026-12-13");
  });
});

describe("groupMessagesByDay", () => {
  it("groups consecutive messages by day in order", () => {
    const groups = groupMessagesByDay([
      message("1", "2026-12-12T10:00:00.000Z"),
      message("2", "2026-12-12T10:04:00.000Z"),
      message("3", "2026-12-13T09:00:00.000Z"),
    ]);

    expect(groups.map((group) => group.key)).toEqual([
      "2026-12-12",
      "2026-12-13",
    ]);
    expect(groups[0].messages).toHaveLength(2);
    expect(groups[1].messages).toHaveLength(1);
  });

  it("returns an empty list for no messages", () => {
    expect(groupMessagesByDay([])).toEqual([]);
  });
});

describe("shouldShowSender", () => {
  it("hides the sender for a consecutive message from the same person", () => {
    const first = message("1", "2026-12-13T10:00:00.000Z");
    const second = message("2", "2026-12-13T10:02:00.000Z");
    expect(shouldShowSender(first, second)).toBe(false);
  });

  it("shows the sender when the person changes", () => {
    const first = message("1", "2026-12-13T10:00:00.000Z");
    const second = message("2", "2026-12-13T10:02:00.000Z", "dev");
    expect(shouldShowSender(first, second)).toBe(true);
  });

  it("shows the sender again after a long pause", () => {
    const first = message("1", "2026-12-13T10:00:00.000Z");
    const second = message("2", "2026-12-13T10:12:00.000Z");
    expect(shouldShowSender(first, second)).toBe(true);
  });

  it("shows the sender at the start of a new day", () => {
    const first = message("1", "2026-12-12T12:00:00.000Z");
    const second = message("2", "2026-12-13T12:00:00.000Z");
    expect(shouldShowSender(first, second)).toBe(true);
  });
});
