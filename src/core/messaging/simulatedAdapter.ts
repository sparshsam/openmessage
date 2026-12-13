import { nextDeliveryState } from "./delivery";
import { seedConversations, seedMessages } from "./fixtures";
import type {
  Message,
  MessagingPort,
  MessagingSnapshot,
  SearchResult,
  SendMessageInput,
  Unsubscribe,
} from "./types";
import { MatrixMessagingAdapter } from "../matrix/matrixAdapter";
import { OutboxStore } from "../outbox/outboxStore";
import { TimelineStore } from "../timeline/timelineStore";

interface SimulatedOptions {
  persistence?: boolean;
  autoAdvance?: boolean;
}

function cloneSnapshot(snapshot: MessagingSnapshot): MessagingSnapshot {
  return {
    ...snapshot,
    conversations: snapshot.conversations.map((conversation) => ({
      ...conversation,
    })),
    messages: Object.fromEntries(
      Object.entries(snapshot.messages).map(([id, messages]) => [
        id,
        messages.map((message) => ({
          ...message,
          reactions: message.reactions.map((reaction) => ({ ...reaction })),
        })),
      ]),
    ),
  };
}

export class SimulatedMessagingAdapter implements MessagingPort {
  readonly capabilities = {
    attachments: true,
    voice: true,
    push: false,
    recovery: false,
    deviceVerification: false,
  };

  private listeners = new Set<() => void>();
  private snapshot: MessagingSnapshot;
  private readonly timeline?: TimelineStore;
  private readonly outbox?: OutboxStore;
  private readonly autoAdvance: boolean;
  private counter = 0;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private initialized = false;
  private destroyed = false;

  constructor(options: SimulatedOptions = {}) {
    const persistence = options.persistence ?? true;
    this.autoAdvance = options.autoAdvance ?? true;
    this.timeline = persistence ? new TimelineStore() : undefined;
    this.outbox = persistence ? new OutboxStore() : undefined;
    this.snapshot = {
      conversations: seedConversations.map((conversation) => ({
        ...conversation,
        members: [...conversation.members],
      })),
      messages: Object.fromEntries(
        Object.entries(seedMessages).map(([id, messages]) => [
          id,
          messages.map((message) => ({
            ...message,
            reactions: [...message.reactions],
          })),
        ]),
      ),
      connection: "online",
      simulated: true,
    };
  }

  getSnapshot = (): MessagingSnapshot => this.snapshot;

  subscribe = (listener: () => void): Unsubscribe => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  async init(): Promise<void> {
    if (this.initialized || this.destroyed || !this.timeline) return;
    this.initialized = true;

    try {
      for (const conversation of this.snapshot.conversations) {
        if (this.destroyed) return;
        const persisted = await this.timeline.list(conversation.id, 200);
        if (persisted.length === 0) continue;

        const existing = new Set(
          (this.snapshot.messages[conversation.id] ?? []).map((message) => message.id),
        );
        const merged = [
          ...(this.snapshot.messages[conversation.id] ?? []),
          ...persisted.filter((message) => !existing.has(message.id)),
        ].sort((a, b) => a.timestamp.localeCompare(b.timestamp));

        this.snapshot.messages[conversation.id] = merged;
      }

      if (!this.destroyed) this.emit();
    } catch {
      // IndexedDB can be unavailable or evicted. Seeded data remains usable.
    }
  }

  async sendMessage(input: SendMessageInput): Promise<void> {
    const body = input.body.trim();
    if (!body && !input.media) return;

    const conversation = this.snapshot.conversations.find(
      (item) => item.id === input.conversationId,
    );
    if (!conversation) return;

    const timestamp = new Date().toISOString();
    const id = `local-${Date.now()}-${++this.counter}`;
    const reply = input.replyToId
      ? this.findMessage(input.replyToId)
      : undefined;

    const message: Message = {
      id,
      conversationId: input.conversationId,
      senderId: "you",
      senderName: "You",
      body: body || input.media?.alt || "Attachment",
      timestamp,
      state: "pending",
      mine: true,
      kind: input.kind ?? "text",
      reactions: [],
      media: input.media,
      replyTo: reply
        ? {
            id: reply.id,
            senderName: reply.senderName,
            excerpt: reply.body.slice(0, 90),
          }
        : undefined,
    };

    this.snapshot.messages[input.conversationId] = [
      ...(this.snapshot.messages[input.conversationId] ?? []),
      message,
    ];
    this.updateConversation(input.conversationId, message.body, timestamp);
    this.emit();

    void this.timeline?.putMany([message]);
    void this.outbox?.enqueue({
      id,
      conversationId: input.conversationId,
      body: message.body,
      createdAt: timestamp,
    });

    if (this.snapshot.connection === "online" && this.autoAdvance) {
      this.scheduleAdvance(id);
    }
  }

  async retryMessage(messageId: string): Promise<void> {
    const found = this.findMessage(messageId);
    if (!found) return;
    this.setMessageState(messageId, "pending");
    if (this.snapshot.connection === "online" && this.autoAdvance) {
      this.scheduleAdvance(messageId);
    }
  }

  setOnline(online: boolean): void {
    this.snapshot.connection = online ? "online" : "offline";
    this.emit();
    if (online) this.flushPending();
  }

  markRead(conversationId: string): void {
    const conversation = this.snapshot.conversations.find(
      (item) => item.id === conversationId,
    );
    if (!conversation || conversation.unread === 0) return;
    conversation.unread = 0;
    this.emit();
  }

  toggleReaction(messageId: string, emoji: string): void {
    const message = this.findMessage(messageId);
    if (!message) return;

    const existing = message.reactions.find((reaction) => reaction.emoji === emoji);
    if (existing?.mine) {
      existing.count -= 1;
      existing.mine = false;
      if (existing.count <= 0) {
        message.reactions = message.reactions.filter(
          (reaction) => reaction.emoji !== emoji,
        );
      }
    } else if (existing) {
      existing.count += 1;
      existing.mine = true;
    } else {
      message.reactions = [
        ...message.reactions,
        { emoji, count: 1, mine: true },
      ];
    }

    this.emit();
    void this.timeline?.putMany([message]);
  }

  async editMessage(messageId: string, body: string): Promise<void> {
    const message = this.findMessage(messageId);
    if (!message || !message.mine || !body.trim()) return;
    message.body = body.trim();
    message.edited = true;
    this.emit();
    void this.timeline?.putMany([message]);
  }

  async deleteMessage(messageId: string): Promise<void> {
    const message = this.findMessage(messageId);
    if (!message || !message.mine) return;
    message.deleted = true;
    message.body = "";
    message.reactions = [];
    this.emit();
    void this.timeline?.putMany([message]);
  }

  search(query: string): SearchResult[] {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];

    const results: SearchResult[] = [];
    for (const conversation of this.snapshot.conversations) {
      for (const message of this.snapshot.messages[conversation.id] ?? []) {
        if (message.deleted || message.kind === "system") continue;
        if (!message.body.toLowerCase().includes(needle)) continue;
        results.push({
          conversationId: conversation.id,
          conversationName: conversation.name,
          messageId: message.id,
          snippet: message.body,
          timestamp: message.timestamp,
        });
      }
    }

    return results
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 30);
  }

  async resetLocalData(): Promise<void> {
    await this.outbox?.clear();
    await this.timeline?.clear();
    this.snapshot.messages = Object.fromEntries(
      Object.keys(this.snapshot.messages).map((id) => [id, []]),
    );
    this.emit();
  }

  destroy(): void {
    this.destroyed = true;
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
    void this.outbox?.close().catch(() => undefined);
    void this.timeline?.close().catch(() => undefined);
  }

  private findMessage(messageId: string): Message | undefined {
    for (const messages of Object.values(this.snapshot.messages)) {
      const found = messages.find((message) => message.id === messageId);
      if (found) return found;
    }
    return undefined;
  }

  private updateConversation(
    conversationId: string,
    lastMessage: string,
    lastAt: string,
  ): void {
    const conversation = this.snapshot.conversations.find(
      (item) => item.id === conversationId,
    );
    if (!conversation) return;
    conversation.lastMessage = lastMessage;
    conversation.lastAt = lastAt;
  }

  private setMessageState(messageId: string, state: Message["state"]): void {
    const message = this.findMessage(messageId);
    if (!message) return;
    message.state = state;
    this.emit();
    if (state !== "pending" && state !== "failed") {
      void this.timeline?.putMany([message]);
    }
  }

  private scheduleAdvance(messageId: string): void {
    const advance = (delay: number) => {
      const timer = setTimeout(() => {
        this.timers.delete(timer);
        const message = this.findMessage(messageId);
        if (!message) return;
        if (message.state === "failed") return;
        const next = nextDeliveryState(message.state);
        this.setMessageState(messageId, next);
        if (next === "sent") {
          void this.outbox?.remove(messageId);
        }
        if (next !== "read" && next !== "failed") advance(delay);
      }, delay);
      this.timers.add(timer);
    };

    advance(450);
  }

  private flushPending(): void {
    for (const messages of Object.values(this.snapshot.messages)) {
      for (const message of messages) {
        if (!message.mine || message.state !== "pending") continue;
        this.setMessageState(message.id, "sent");
        void this.outbox?.remove(message.id);
        if (this.autoAdvance) {
          const timer = setTimeout(() => {
            this.timers.delete(timer);
            this.setMessageState(message.id, "delivered");
            const readTimer = setTimeout(() => {
              this.timers.delete(readTimer);
              this.setMessageState(message.id, "read");
            }, 900);
            this.timers.add(readTimer);
          }, 500);
          this.timers.add(timer);
        }
      }
    }
  }

  private emit(): void {
    this.snapshot = cloneSnapshot(this.snapshot);
    for (const listener of this.listeners) listener();
  }
}

export function createMessagingAdapter(): MessagingPort {
  const mode = import.meta.env.VITE_MESSAGING_MODE ?? "simulated";
  if (mode === "matrix") {
    const baseUrl = import.meta.env.VITE_MATRIX_HOMESERVER_URL;
    if (!baseUrl) {
      throw new Error(
        "VITE_MATRIX_HOMESERVER_URL is required when VITE_MESSAGING_MODE=matrix.",
      );
    }
    return new MatrixMessagingAdapter({ baseUrl });
  }
  return new SimulatedMessagingAdapter();
}
