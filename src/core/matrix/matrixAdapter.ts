import type { MatrixClient, MatrixEvent, Room } from "matrix-js-sdk";
import { decryptFile, encryptFile, type EncryptedFileRef } from "./encryptedMedia";
import { subscribeToWebPush } from "../push/webPush";
import { loginWithPassword, registerWithToken, setDisplayName } from "./auth";
import type { MatrixSession } from "./session";
import { clearSession, loadSession, saveSession } from "./session";
import { OutboxStore } from "../outbox/outboxStore";
import { TimelineStore } from "../timeline/timelineStore";
import type {
  AccountCapabilities,
  Conversation,
  DeliveryState,
  LoginAccountInput,
  MatrixDeviceInfo,
  Message,
  MessagingPort,
  MessagingSnapshot,
  Person,
  RegisterAccountInput,
  SearchResult,
  SendAttachmentInput,
  SendMessageInput,
  Unsubscribe,
  VerificationState,
} from "../messaging/types";

interface VerificationLike {
  phase: number;
  initiatedByMe: boolean;
  isSelfVerification: boolean;
  otherDeviceId?: string;
  methods: string[];
  verifier?: {
    on(event: string, listener: (...args: never[]) => void): void;
    verify(): Promise<void>;
  };
  on(event: string, listener: () => void): void;
  accept(): Promise<void>;
  cancel(): Promise<void>;
  startVerification(method: string): Promise<VerificationLike["verifier"]>;
}

interface SasLike {
  sas: { emoji?: Array<[string, string]> };
  confirm(): Promise<void>;
  mismatch(): void;
  cancel(): void;
}

interface MatrixContent {
  msgtype?: string;
  body?: string;
  url?: string;
  filename?: string;
  info?: { duration?: number; w?: number; h?: number; mimetype?: string; size?: number };
  file?: EncryptedFileRef;
  redacts?: string;
  "m.relates_to"?: {
    rel_type?: string;
    event_id?: string;
    key?: string;
  };
  "m.new_content"?: { body?: string; msgtype?: string };
}

interface MatrixRelation {
  rel_type?: string;
  event_id?: string;
  key?: string;
}

const TONES = ["#40566b", "#4f6b57", "#7a6436", "#8a5a44", "#6b4f6b"];

function toneFor(id: string): string {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return TONES[Math.abs(hash) % TONES.length];
}

function relationOf(content: MatrixContent): MatrixRelation {
  return content["m.relates_to"] ?? {};
}

function eventIdOf(event: MatrixEvent): string | undefined {
  return event.getId();
}

function redactionTarget(event: MatrixEvent): string | undefined {
  const content = event.getContent<MatrixContent>();
  return (
    content.redacts ??
    (event as unknown as { event?: { redacts?: string } }).event?.redacts
  );
}

function deliveryFor(
  event: MatrixEvent,
  mine: boolean,
  room: Room,
  me: string,
): DeliveryState {
  if (!mine) return "read";
  const status = event.status;
  if (status === "not_sent" || status === "cancelled") return "failed";
  if (status === "sending" || status === "queued" || status === "encrypting") {
    return "pending";
  }
  const id = eventIdOf(event);
  if (!id) return "pending";
  const others = room
    .getMembersWithMembership("join")
    .filter((member) => member.userId !== me);
  return others.some((member) => room.hasUserReadEvent(member.userId, id))
    ? "read"
    : "delivered";
}

function kindFor(msgtype: string | undefined): Message["kind"] {
  if (msgtype === "m.image" || msgtype === "m.video") return "image";
  if (msgtype === "m.audio") return "voice";
  if (msgtype === "m.file") return "file";
  return "text";
}

async function sendRaw(
  client: MatrixClient,
  roomId: string,
  eventType: string,
  content: unknown,
  txnId?: string,
): Promise<unknown> {
  return (
    client.sendEvent as unknown as (
      roomId: string,
      eventType: string,
      content: unknown,
      txnId?: string,
    ) => Promise<unknown>
  )(roomId, eventType, content, txnId);
}

export class MatrixMessagingAdapter implements MessagingPort {
  readonly capabilities: AccountCapabilities = {
    attachments: true,
    voice: true,
    push: false,
    recovery: true,
    deviceVerification: false,
  };

  private readonly baseUrl: string;
  private client: MatrixClient | null = null;
  private session: MatrixSession | null = null;
  private cachedSecretStorageKey: Uint8Array | null = null;
  private cachedSecretStorageKeyId: string | null = null;
  private listeners = new Set<() => void>();
  private snapshot: MessagingSnapshot = {
    conversations: [],
    messages: {},
    connection: "connecting",
    simulated: false,
  };
  private readonly timeline = new TimelineStore();
  private readonly outbox = new OutboxStore();
  private initialized = false;
  private mediaUrls = new Map<string, string>();
  private preferences = { readReceipts: true, typingIndicators: true };
  private forcedOffline = false;
  private verificationState: VerificationState = { status: "idle" };
  private verificationListeners = new Set<(state: VerificationState) => void>();
  private verificationRequest: VerificationLike | null = null;
  private sasCallbacks: SasLike | null = null;
  private verifierBound = false;
  private destroyed = false;
  private rebuildTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(options: { baseUrl: string }) {
    this.baseUrl = options.baseUrl.replace(/\/$/, "");
  }

  isAuthenticated(): boolean {
    return Boolean(this.client?.isLoggedIn());
  }

  async hasRecovery(): Promise<boolean> {
    return (await this.client?.getCrypto()?.isSecretStorageReady()) ?? false;
  }

  async hasAccountRecovery(): Promise<boolean> {
    const keyId = await this.client?.secretStorage.getDefaultKeyId();
    return Boolean(keyId);
  }

  async restoreRecoveryKey(recoveryKey: string): Promise<void> {
    const client = this.requireClient();
    const crypto = client.getCrypto();
    if (!crypto) throw new Error("Encryption is not initialised on this device.");
    const keyId = await client.secretStorage.getDefaultKeyId();
    if (!keyId) throw new Error("No key backup is configured for this account.");

    const { decodeRecoveryKey } = await import(
      "matrix-js-sdk/lib/crypto-api/recovery-key.js"
    );
    const key = decodeRecoveryKey(recoveryKey.replace(/\s+/g, " ").trim());
    this.cachedSecretStorageKeyId = keyId;
    this.cachedSecretStorageKey = key;

    await crypto.loadSessionBackupPrivateKeyFromSecretStorage();
    const check = await crypto.checkKeyBackupAndEnable();
    if (!check) throw new Error("No server-side key backup was found.");
    await crypto.restoreKeyBackup();
    this.rebuild();
  }

  async getDisplayName(): Promise<string | undefined> {
    const userId = this.session?.userId;
    if (!userId) return undefined;
    const cached = this.client?.getUser(userId)?.displayName;
    if (cached) return cached;
    const response = await fetch(
      `${this.baseUrl}/_matrix/client/v3/profile/${encodeURIComponent(userId)}`,
      { headers: { Authorization: `Bearer ${this.session?.accessToken}` } },
    );
    if (!response.ok) return undefined;
    const data = (await response.json()) as { displayname?: string };
    return data.displayname;
  }

  getSnapshot = (): MessagingSnapshot => this.snapshot;

  subscribe = (listener: () => void): Unsubscribe => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  setOnline(online: boolean): void {
    this.forcedOffline = !online;
    this.snapshot = {
      ...this.snapshot,
      connection: online ? "online" : "offline",
    };
    this.emit();
    if (online) void this.flushOutbox();
  }

  async init(): Promise<void> {
    if (this.initialized || this.destroyed) return;
    this.initialized = true;

    const session = await loadSession();
    if (!session) {
      this.snapshot.connection = "offline";
      this.emit();
      return;
    }

    try {
      await this.connect(session);
    } catch (error) {
      console.error("Matrix connection failed", error);
      this.snapshot.connection = "offline";
      this.emit();
    }
  }

  async registerAccount(
    input: RegisterAccountInput,
  ): Promise<{ recoveryKey?: string; recoveryError?: string }> {
    const session = await registerWithToken({
      baseUrl: this.baseUrl,
      token: input.token,
      username: input.username,
      password: input.password,
      displayName: input.displayName,
    });
    await saveSession(session);
    await this.connect(session);

    try {
      const recoveryKey = await this.setupRecovery(input.password);
      return { recoveryKey };
    } catch (error) {
      return {
        recoveryError:
          error instanceof Error ? error.message : "Could not set up recovery.",
      };
    }
  }

  async loginAccount(input: LoginAccountInput): Promise<void> {
    const session = await loginWithPassword({
      baseUrl: this.baseUrl,
      username: input.username,
      password: input.password,
    });
    await saveSession(session);
    await this.connect(session);
  }

  async joinRoom(roomId: string): Promise<void> {
    await this.requireClient().joinRoom(roomId);
    this.rebuild();
  }

  async logout(): Promise<void> {
    this.client?.stopClient();
    for (const url of this.mediaUrls.values()) URL.revokeObjectURL(url);
    this.mediaUrls.clear();
    this.client = null;
    this.session = null;
    await clearSession();
    this.snapshot = {
      conversations: [],
      messages: {},
      connection: "offline",
      simulated: false,
    };
    this.emit();
  }

  async setupRecovery(password: string): Promise<string> {
    const crypto = this.client?.getCrypto();
    if (!crypto || !this.session) {
      throw new Error("Sign in before setting up recovery.");
    }
    if (await crypto.isSecretStorageReady()) {
      throw new Error(
        "Recovery is already set up for this account. Use the existing recovery key.",
      );
    }

    const generated = await crypto.createRecoveryKeyFromPassphrase();
    await crypto.bootstrapSecretStorage({
      setupNewSecretStorage: true,
      setupNewKeyBackup: true,
      createSecretStorageKey: async () => generated,
    });
    await crypto.bootstrapCrossSigning({
      setupNewCrossSigning: true,
      authUploadDeviceSigningKeys: async (makeRequest) => {
        await makeRequest({
          type: "m.login.password",
          identifier: { type: "m.id.user", user: this.session?.userId },
          password,
        });
      },
    });

    if (generated.encodedPrivateKey) return generated.encodedPrivateKey;

    const { encodeRecoveryKey } = await import(
      "matrix-js-sdk/lib/crypto-api/recovery-key.js"
    );
    return encodeRecoveryKey(generated.privateKey) ?? "Recovery key created";
  }

  async setDisplayName(name: string): Promise<void> {
    if (!this.session) return;
    await setDisplayName(
      this.baseUrl,
      this.session.accessToken,
      this.session.userId,
      name,
    );
  }

  async sendMessage(input: SendMessageInput): Promise<void> {
    const client = this.requireClient();
    const txnId = `om-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const content: MatrixContent = {
      msgtype: "m.text",
      body: input.body.trim(),
    };
    if (input.replyToId) {
      content["m.relates_to"] = {
        rel_type: "m.in_reply_to",
        event_id: input.replyToId,
      };
    }

    const createdAt = new Date().toISOString();
    await this.outbox.enqueue({
      id: txnId,
      conversationId: input.conversationId,
      body: input.body.trim(),
      createdAt,
    });

    if (this.snapshot.connection !== "online") {
      const local: Message = {
        id: `local-${txnId}`,
        conversationId: input.conversationId,
        senderId: this.session?.userId ?? "you",
        senderName: this.session?.userId ?? "You",
        body: input.body.trim(),
        timestamp: createdAt,
        state: "pending",
        mine: true,
        kind: "text",
        reactions: [],
      };
      this.snapshot.messages = {
        ...this.snapshot.messages,
        [input.conversationId]: [
          ...(this.snapshot.messages[input.conversationId] ?? []),
          local,
        ],
      };
      this.emit();
      return;
    }

    try {
      await sendRaw(client, input.conversationId, "m.room.message", content, txnId);
      await this.outbox.remove(txnId);
      this.rebuild();
    } catch (error) {
      await this.outbox.markAttempt(
        txnId,
        "failed",
        error instanceof Error ? error.message : "Send failed",
      );
      this.rebuild();
      throw error;
    }
  }

  async listDevices(): Promise<MatrixDeviceInfo[]> {
    const client = this.requireClient();
    const { devices } = await client.getDevices();
    return devices.map((device) => ({
      deviceId: device.device_id,
      displayName: device.display_name ?? undefined,
      lastSeenIp: device.last_seen_ip ?? undefined,
      lastSeenTs: device.last_seen_ts ?? undefined,
      current: device.device_id === this.session?.deviceId,
    }));
  }

  async revokeDevice(deviceId: string): Promise<void> {
    if (deviceId === this.session?.deviceId) {
      throw new Error("Use sign out to end this device's session.");
    }
    await this.requireClient().deleteDevice(deviceId);
  }

  async startVerification(deviceId: string): Promise<void> {
    const client = this.requireClient();
    const crypto = client.getCrypto();
    const userId = this.session?.userId;
    if (!crypto || !userId) throw new Error("Encryption is not available.");
    this.sasCallbacks = null;
    this.verifierBound = false;
    const request = (await crypto.requestDeviceVerification(
      userId,
      deviceId,
    )) as unknown as VerificationLike;
    this.attachVerification(request);
  }

  async acceptVerification(): Promise<void> {
    if (!this.verificationRequest) return;
    try {
      await this.verificationRequest.accept();
      await this.updateVerification(this.verificationRequest);
    } catch (error) {
      this.setVerificationState({
        ...this.verificationState,
        status: "error",
        error:
          error instanceof Error ? error.message : "Could not accept verification.",
      });
    }
  }

  getVerificationState(): VerificationState {
    return this.verificationState;
  }

  subscribeVerification(
    listener: (state: VerificationState) => void,
  ): () => void {
    this.verificationListeners.add(listener);
    listener(this.verificationState);
    return () => this.verificationListeners.delete(listener);
  }

  async confirmVerification(): Promise<void> {
    if (!this.sasCallbacks) return;
    this.setVerificationState({ ...this.verificationState, status: "confirming" });
    await this.sasCallbacks.confirm();
  }

  mismatchVerification(): void {
    this.sasCallbacks?.mismatch();
    this.setVerificationState({
      ...this.verificationState,
      status: "cancelled",
      error: "The emoji did not match.",
    });
  }

  cancelVerification(): void {
    this.sasCallbacks?.cancel();
    void this.verificationRequest?.cancel();
    this.setVerificationState({ ...this.verificationState, status: "cancelled" });
  }

  async setMuted(roomId: string, muted: boolean): Promise<void> {
    const client = this.requireClient();
    const ruleId = `openmessage-mute-${Math.abs(
      Array.from(roomId).reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) | 0, 0),
    )}`;
    if (muted) {
      await client.addPushRule("global", "room" as never, ruleId, {
        actions: ["dont_notify"],
        conditions: [{ kind: "event_match", key: "room_id", pattern: roomId }],
      } as never);
    } else {
      try {
        await client.deletePushRule("global", "room" as never, ruleId);
      } catch {
        // The rule may already be absent.
      }
    }
    this.rebuild();
  }

  async enablePush(): Promise<void> {
    const gateway = import.meta.env.VITE_PUSH_GATEWAY_URL;
    const vapid = import.meta.env.VITE_WEB_PUSH_PUBLIC_KEY;
    if (!gateway || !vapid) {
      throw new Error("Push is not configured in this build.");
    }
    const subscription = await subscribeToWebPush(vapid);
    if (!subscription || !this.session) {
      throw new Error("Notification permission was not granted.");
    }
    const response = await fetch(
      `${this.baseUrl}/_matrix/client/v3/pushers/set`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.session.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pushkey: subscription.endpoint,
          kind: "http",
          app_id: "org.kovina.openmessage",
          app_display_name: "OpenMessage",
          device_display_name: "OpenMessage PWA",
          lang: "en",
          data: {
            url: gateway.replace(/\/$/, "").endsWith("/_matrix/push/v1/notify")
              ? gateway.replace(/\/$/, "")
              : `${gateway.replace(/\/$/, "")}/_matrix/push/v1/notify`,
            format: "event_id_only",
            endpoint: subscription.endpoint,
            keys: subscription.keys,
          },
        }),
      },
    );
    if (!response.ok) {
      throw new Error("The homeserver rejected the push registration.");
    }
  }

  async disablePush(): Promise<void> {
    if (!this.session) return;
    const response = await fetch(`${this.baseUrl}/_matrix/client/v3/pushers`, {
      headers: { Authorization: `Bearer ${this.session.accessToken}` },
    });
    if (!response.ok) return;
    const data = (await response.json()) as {
      pushers?: Array<{ app_id: string; pushkey: string }>;
    };
    for (const pusher of data.pushers ?? []) {
      if (pusher.app_id !== "org.kovina.openmessage") continue;
      await fetch(
        `${this.baseUrl}/_matrix/client/v3/pushers/${encodeURIComponent(pusher.app_id)}/${encodeURIComponent(pusher.pushkey)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${this.session.accessToken}` },
        },
      );
    }
  }

  async sendAttachment(input: SendAttachmentInput): Promise<void> {
    if (this.snapshot.connection !== "online") {
      throw new Error("Reconnect before sending an attachment.");
    }
    const client = this.requireClient();
    const payload = await encryptFile(input.file);
    const upload = await client.uploadContent(
      new Blob([payload.ciphertext], { type: "application/octet-stream" }),
      { type: "application/octet-stream", includeFilename: false },
    );
    const msgtype =
      input.kind === "image" ? "m.image" : input.kind === "voice" ? "m.audio" : "m.file";
    const content: Record<string, unknown> = {
      msgtype,
      body: input.filename,
      info: {
        mimetype: payload.mimetype,
        size: payload.size,
        ...(input.kind === "voice" && input.durationSeconds
          ? { duration: Math.round(input.durationSeconds * 1000) }
          : {}),
      },
      file: { ...payload.file, url: upload.content_uri },
      ...(input.kind === "voice" ? { "org.matrix.msc3245.voice": {} } : {}),
    };
    if (input.replyToId) {
      content["m.relates_to"] = {
        rel_type: "m.in_reply_to",
        event_id: input.replyToId,
      };
    }
    await sendRaw(client, input.conversationId, "m.room.message", content);
    this.rebuild();
  }

  async loadMedia(messageId: string): Promise<string | null> {
    const cached = this.mediaUrls.get(messageId);
    if (cached) return cached;
    const target = this.findEvent(messageId);
    if (!target || !this.session) return null;
    const content = target.event.getContent<MatrixContent>();
    const source = content.file?.url ?? content.url;
    if (!source) return null;

    try {
      let bytes = await this.fetchMedia(source);
      if (content.file) {
        bytes = await decryptFile(content.file, bytes);
      }
      const blob = new Blob([bytes], {
        type: content.info?.mimetype ?? "application/octet-stream",
      });
      const objectUrl = URL.createObjectURL(blob);
      this.mediaUrls.set(messageId, objectUrl);
      return objectUrl;
    } catch (error) {
      console.error("Media load failed", error);
      return null;
    }
  }

  async retryMessage(messageId: string): Promise<void> {
    const client = this.requireClient();
    const room = client.getRooms().find((candidate) =>
      candidate.getLiveTimeline().getEvents().some(
        (event) => eventIdOf(event) === messageId,
      ),
    );
    const event = room
      ?.getLiveTimeline()
      .getEvents()
      .find((candidate) => eventIdOf(candidate) === messageId);
    if (!room || !event) return;
    await client.resendEvent(event, room);
    this.rebuild();
  }

  configurePreferences(prefs: {
    readReceipts: boolean;
    typingIndicators: boolean;
  }): void {
    this.preferences = prefs;
    if (!prefs.typingIndicators) {
      for (const room of this.client?.getRooms() ?? []) {
        void this.client?.sendTyping(room.roomId, false, 1);
      }
    }
  }

  setTyping(conversationId: string, typing: boolean): void {
    if (!this.preferences.typingIndicators || !this.client) return;
    void this.client.sendTyping(conversationId, typing, 4000);
  }

  markRead(conversationId: string): void {
    if (!this.preferences.readReceipts) return;
    const room = this.client?.getRoom(conversationId);
    const events = room?.getLiveTimeline().getEvents() ?? [];
    const last = [...events].reverse().find((event) => event.getType() === "m.room.message");
    if (last) void this.client?.sendReadReceipt(last);
  }

  toggleReaction(messageId: string, emoji: string): void {
    const target = this.findEvent(messageId);
    if (!target) return;
    void sendRaw(this.requireClient(), target.room.roomId, "m.reaction", {
      "m.relates_to": {
        rel_type: "m.annotation",
        event_id: messageId,
        key: emoji,
      },
    });
  }

  async editMessage(messageId: string, body: string): Promise<void> {
    const target = this.findEvent(messageId);
    if (!target || !body.trim()) return;
    await sendRaw(this.requireClient(), target.room.roomId, "m.room.message", {
      msgtype: "m.text",
      body: `* ${body.trim()}`,
      "m.new_content": { msgtype: "m.text", body: body.trim() },
      "m.relates_to": {
        rel_type: "m.replace",
        event_id: messageId,
      },
    });
  }

  async deleteMessage(messageId: string): Promise<void> {
    const target = this.findEvent(messageId);
    if (!target) return;
    await this.requireClient().redactEvent(target.room.roomId, messageId);
  }

  search(query: string): SearchResult[] {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    const results: SearchResult[] = [];
    for (const conversation of this.snapshot.conversations) {
      for (const message of this.snapshot.messages[conversation.id] ?? []) {
        if (message.deleted) continue;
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
    await this.outbox.clear();
    await this.timeline.clear();
    await this.logout();
  }

  destroy(): void {
    this.destroyed = true;
    if (this.rebuildTimer) clearTimeout(this.rebuildTimer);
    for (const url of this.mediaUrls.values()) URL.revokeObjectURL(url);
    this.mediaUrls.clear();
    this.client?.stopClient();
  }

  private requireClient(): MatrixClient {
    if (!this.client) throw new Error("Matrix is not connected.");
    return this.client;
  }

  private async connect(session: MatrixSession): Promise<void> {
    this.client?.stopClient();
    const sdk = await import("matrix-js-sdk");
    const store = new sdk.IndexedDBStore({
      indexedDB: window.indexedDB,
      localStorage: window.localStorage,
    } as never);

    const client = sdk.createClient({
      baseUrl: session.baseUrl,
      userId: session.userId,
      accessToken: session.accessToken,
      deviceId: session.deviceId,
      store,
      useAuthorizationHeader: true,
      cryptoCallbacks: {
        getSecretStorageKey: async ({ keys }: { keys: Record<string, unknown> }) => {
          if (!this.cachedSecretStorageKey || !this.cachedSecretStorageKeyId) {
            return null;
          }
          const keyId = this.cachedSecretStorageKeyId in keys
            ? this.cachedSecretStorageKeyId
            : Object.keys(keys)[0];
          return keyId
            ? ([keyId, this.cachedSecretStorageKey] as [string, Uint8Array])
            : null;
        },
        cacheSecretStorageKey: (
          keyId: string,
          _keyInfo: unknown,
          key: Uint8Array,
        ) => {
          this.cachedSecretStorageKeyId = keyId;
          this.cachedSecretStorageKey = key;
        },
      },
    } as never);

    await client.initRustCrypto();
    this.client = client;
    this.session = session;

    client.on(sdk.ClientEvent.Sync, (state) => {
      if (state === sdk.SyncState.Prepared || state === sdk.SyncState.Syncing) {
        this.snapshot = {
          ...this.snapshot,
          connection: this.forcedOffline ? "offline" : "online",
        };
        this.rebuild();
      }
    });
    client.on(sdk.RoomEvent.Timeline, () => this.scheduleRebuild());
    client.on(sdk.RoomEvent.Name, () => this.scheduleRebuild());
    client.on(sdk.RoomEvent.MyMembership, () => this.scheduleRebuild());
    client.on(sdk.RoomEvent.Redaction, () => this.scheduleRebuild());
    (
      client as unknown as {
        on(event: string, listener: (request: unknown) => void): void;
      }
    ).on("crypto.verificationRequestReceived", (request) => {
      this.handleIncomingVerification(request as VerificationLike);
    });

    await store.startup();
    await client.startClient({ initialSyncLimit: 30, lazyLoadMembers: true });
    await this.flushOutbox();
  }

  private async flushOutbox(): Promise<void> {
    const client = this.client;
    if (!client) return;
    for (const item of await this.outbox.list()) {
      if (item.state !== "pending") continue;
      try {
        await sendRaw(client, item.conversationId, "m.room.message", {
          msgtype: "m.text",
          body: item.body,
        }, item.id);
        await this.outbox.remove(item.id);
      } catch (error) {
        await this.outbox.markAttempt(
          item.id,
          "failed",
          error instanceof Error ? error.message : "Send failed",
        );
      }
    }
    this.rebuild();
  }

  private scheduleRebuild(): void {
    if (this.rebuildTimer) clearTimeout(this.rebuildTimer);
    this.rebuildTimer = setTimeout(() => {
      this.rebuildTimer = null;
      this.rebuild();
    }, 80);
  }

  private rebuild(): void {
    const client = this.client;
    if (!client || this.destroyed) return;
    const me = client.getUserId() ?? "";
    const conversations: Conversation[] = [];
    const messages: Record<string, Message[]> = {};
    const pendingLocals: Record<string, Message[]> = {};
    if (this.forcedOffline) {
      for (const [roomId, roomMessages] of Object.entries(this.snapshot.messages)) {
        const locals = roomMessages.filter(
          (message) => message.id.startsWith("local-") && message.state === "pending",
        );
        if (locals.length > 0) pendingLocals[roomId] = locals;
      }
    }

    for (const room of client.getRooms()) {
      const membership = room.getMyMembership();
      if (membership !== "join" && membership !== "invite") continue;
      const built = membership === "join" ? this.buildMessages(room, me) : [];
      const locals = pendingLocals[room.roomId] ?? [];
      messages[room.roomId] = [...built, ...locals].sort((a, b) =>
        a.timestamp.localeCompare(b.timestamp),
      );
      const conversation = this.buildConversation(room, built, me);
      conversations.push({
        ...conversation,
        invite: membership === "invite",
        lastAt:
          membership === "invite"
            ? new Date().toISOString()
            : conversation.lastAt,
      });
    }

    conversations.sort((a, b) => b.lastAt.localeCompare(a.lastAt));
    this.snapshot = {
      conversations,
      messages,
      connection: this.forcedOffline
        ? "offline"
        : client.isLoggedIn()
          ? "online"
          : "offline",
      simulated: false,
    };
    this.emit();

    const all = Object.values(messages).flat();
    if (all.length > 0) void this.timeline.putMany(all);
  }

  private buildConversation(
    room: Room,
    messages: Message[],
    me: string,
  ): Conversation {
    const members: Person[] = room
      .getMembersWithMembership("join")
      .map((member) => ({
        id: member.userId,
        name: member.name || member.userId,
        tone: toneFor(member.userId),
      }));
    const others = members.filter((member) => member.id !== me);
    const last = messages.at(-1);
    return {
      id: room.roomId,
      name:
        room.name ||
        (others.length === 1
          ? others[0].name
          : `${others.length + 1} people`),
      kind: others.length > 1 ? "group" : "dm",
      members,
      lastMessage: last?.deleted ? "Message deleted" : last?.body ?? "No messages yet",
      lastAt: last?.timestamp ?? new Date(0).toISOString(),
      unread: room.getUnreadNotificationCount(),
      muted: this.isRoomMuted(room.roomId),
      tone: room.name ? toneFor(room.roomId) : others[0]?.tone ?? toneFor(room.roomId),
    };
  }

  private buildMessages(room: Room, me: string): Message[] {
    const events = room.getLiveTimeline().getEvents();
    const redacted = new Set<string>();
    const replacements = new Map<string, string>();
    const reactionMap = new Map<string, Map<string, { count: number; mine: boolean }>>();

    for (const event of events) {
      const content = event.getContent<MatrixContent>();
      const relation = relationOf(content);
      if (event.getType() === "m.room.redaction") {
        const target = redactionTarget(event);
        if (target) redacted.add(target);
      }
      if (event.getType() === "m.reaction" && relation.event_id && relation.key) {
        const byEmoji =
          reactionMap.get(relation.event_id) ??
          new Map<string, { count: number; mine: boolean }>();
        const current = byEmoji.get(relation.key) ?? { count: 0, mine: false };
        byEmoji.set(relation.key, {
          count: current.count + 1,
          mine: current.mine || event.getSender() === me,
        });
        reactionMap.set(relation.event_id, byEmoji);
      }
      if (relation.rel_type === "m.replace" && relation.event_id) {
        const next = content["m.new_content"]?.body;
        if (next) replacements.set(relation.event_id, next);
      }
    }

    const messages: Message[] = [];
    for (const event of events) {
      const type = event.getType();
      const content = event.getContent<MatrixContent>();
      const isRedacted = event.isRedacted();
      const isMessage =
        type === "m.room.message" ||
        (type === "m.room.encrypted" && typeof content.msgtype === "string") ||
        isRedacted;
      if (!isMessage) continue;
      const relation = relationOf(content);
      if (relation.rel_type === "m.replace") continue;

      const id = eventIdOf(event);
      if (!id) continue;
      const sender = event.getSender() ?? "";
      const mine = sender === me;
      const deleted = isRedacted || redacted.has(id);
      const replacement = replacements.get(id);
      const body = deleted
        ? ""
        : replacement ?? content.body ?? "Encrypted message (keys unavailable)";
      const kind = kindFor(content.msgtype);
      const reactions = [...(reactionMap.get(id)?.entries() ?? [])].map(
        ([emoji, value]) => ({ emoji, count: value.count, mine: value.mine }),
      );

      const media =
        kind === "image" || kind === "voice" || kind === "file"
          ? {
              alt: body,
              simulated: false,
              filename: content.body,
              mimetype: content.info?.mimetype,
              sizeBytes: content.info?.size,
              durationSeconds: content.info?.duration
                ? Math.round(content.info.duration / 1000)
                : undefined,
              width: content.info?.w,
              height: content.info?.h,
              encrypted: content.file,
              url: content.url,
              loadable: Boolean(content.file?.url ?? content.url),
            }
          : undefined;

      messages.push({
        id,
        conversationId: room.roomId,
        senderId: sender,
        senderName: room.getMember(sender)?.name || sender,
        body,
        timestamp: new Date(event.getTs()).toISOString(),
        state: deliveryFor(event, mine, room, me),
        mine,
        kind,
        reactions: deleted ? [] : reactions,
        edited: deleted ? undefined : Boolean(replacement) || undefined,
        deleted: deleted || undefined,
        media,
      });
    }

    const byId = new Map(messages.map((message) => [message.id, message]));
    for (const event of events) {
      const content = event.getContent<MatrixContent>();
      const relation = relationOf(content);
      if (relation.rel_type !== "m.in_reply_to" || !relation.event_id) continue;
      const id = eventIdOf(event);
      const message = id ? byId.get(id) : undefined;
      const target = byId.get(relation.event_id);
      if (message && target) {
        message.replyTo = {
          id: target.id,
          senderName: target.senderName,
          excerpt: target.body.slice(0, 90),
        };
      }
    }

    return messages.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }

  private async fetchMedia(mxcUrl: string): Promise<Uint8Array<ArrayBuffer>> {
    const match = /^mxc:\/\/([^/]+)\/(.+)$/.exec(mxcUrl);
    if (!match || !this.session) throw new Error("Invalid media URL.");
    const endpoint = `${this.baseUrl}/_matrix/client/v1/media/download/${encodeURIComponent(match[1])}/${encodeURIComponent(match[2])}`;
    const response = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${this.session.accessToken}` },
    });
    if (!response.ok) throw new Error(`Media download failed: ${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
  }

  private isRoomMuted(roomId: string): boolean {
    const rules = (this.client?.pushRules as {
      global?: { room?: Array<{ actions: string[]; conditions?: Array<{ kind: string; key?: string; pattern?: string }> }> };
    } | undefined)?.global?.room;
    return Boolean(
      rules?.some(
        (rule) =>
          rule.actions.includes("dont_notify") &&
          rule.conditions?.some(
            (condition) =>
              condition.kind === "event_match" &&
              condition.key === "room_id" &&
              condition.pattern === roomId,
          ),
      ),
    );
  }

  private setVerificationState(state: VerificationState): void {
    this.verificationState = state;
    for (const listener of this.verificationListeners) listener(state);
  }

  private async handleIncomingVerification(
    request: VerificationLike,
  ): Promise<void> {
    if (!request.isSelfVerification) return;
    this.attachVerification(request);
    try {
      if (request.phase === 2) await request.accept();
    } catch (error) {
      this.setVerificationState({
        status: "error",
        deviceId: request.otherDeviceId,
        error: error instanceof Error ? error.message : "Verification failed.",
      });
    }
  }

  private attachVerification(request: VerificationLike): void {
    this.verificationRequest = request;
    this.verifierBound = false;
    this.sasCallbacks = null;
    const update = () => void this.updateVerification(request);
    request.on("change", update);
    update();
  }

  private async updateVerification(request: VerificationLike): Promise<void> {
    const deviceId = request.otherDeviceId;
    if (request.phase === 6) {
      this.setVerificationState({ status: "done", deviceId });
      return;
    }
    if (request.phase === 5) {
      this.setVerificationState({ status: "cancelled", deviceId });
      return;
    }
    if (request.phase === 2) {
      this.setVerificationState({ status: "requested", deviceId });
      return;
    }
    if (request.phase === 3) {
      this.setVerificationState({ status: "ready", deviceId });
      if (
        request.initiatedByMe &&
        !this.verifierBound &&
        request.methods.includes("m.sas.v1")
      ) {
        try {
          const verifier = await request.startVerification("m.sas.v1");
          this.bindVerifier(verifier);
        } catch (error) {
          this.setVerificationState({
            status: "error",
            deviceId,
            error: error instanceof Error ? error.message : "Could not start SAS.",
          });
        }
      }
      return;
    }
    if (request.phase === 4 && request.verifier && !this.verifierBound) {
      this.bindVerifier(request.verifier);
    }
  }

  private bindVerifier(verifier: VerificationLike["verifier"]): void {
    if (!verifier || this.verifierBound) return;
    this.verifierBound = true;
    verifier.on("show_sas", (sas: unknown) => {
      this.sasCallbacks = sas as SasLike;
      this.setVerificationState({
        ...this.verificationState,
        status: "sas",
        emoji: this.sasCallbacks.sas.emoji ?? [],
      });
    });
    verifier.on("cancel", () => {
      this.setVerificationState({ ...this.verificationState, status: "cancelled" });
    });
    void verifier.verify().catch((error: unknown) => {
      this.setVerificationState({
        ...this.verificationState,
        status: "error",
        error: error instanceof Error ? error.message : "Verification failed.",
      });
    });
  }

  private findEvent(
    messageId: string,
  ): { room: Room; event: MatrixEvent } | null {
    for (const room of this.client?.getRooms() ?? []) {
      const event = room
        .getLiveTimeline()
        .getEvents()
        .find((candidate) => eventIdOf(candidate) === messageId);
      if (event) return { room, event };
    }
    return null;
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}
