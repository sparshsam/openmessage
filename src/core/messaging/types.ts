export type DeliveryState = "pending" | "sent" | "delivered" | "read" | "failed";

export type MessageKind = "text" | "image" | "voice" | "file" | "system";

export type ConnectionState = "online" | "offline" | "connecting";

export interface Person {
  id: string;
  name: string;
  tone: string;
}

export interface ReplyRef {
  id: string;
  senderName: string;
  excerpt: string;
}

export interface Reaction {
  emoji: string;
  count: number;
  mine: boolean;
}

export interface EncryptedAttachment {
  url: string;
  key: { kty: string; alg: string; key_ops: string[]; ext: boolean; k: string };
  iv: string;
  hashes: { sha256: string };
  v: "v2";
}

export interface MessageMedia {
  alt: string;
  simulated?: boolean;
  durationSeconds?: number;
  width?: number;
  height?: number;
  filename?: string;
  sizeLabel?: string;
  mimetype?: string;
  sizeBytes?: number;
  encrypted?: EncryptedAttachment;
  url?: string;
  loadable?: boolean;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  body: string;
  timestamp: string;
  state: DeliveryState;
  mine: boolean;
  kind: MessageKind;
  reactions: Reaction[];
  replyTo?: ReplyRef;
  edited?: boolean;
  deleted?: boolean;
  media?: MessageMedia;
}

export interface Conversation {
  id: string;
  name: string;
  kind: "dm" | "group";
  members: Person[];
  lastMessage: string;
  lastAt: string;
  unread: number;
  muted: boolean;
  pinned?: boolean;
  invite?: boolean;
  tone: string;
  description?: string;
}

export interface Profile {
  id: string;
  name: string;
}

export interface MessagingSnapshot {
  conversations: Conversation[];
  messages: Record<string, Message[]>;
  connection: ConnectionState;
  simulated: boolean;
}

export interface SendMessageInput {
  conversationId: string;
  body: string;
  replyToId?: string;
  kind?: MessageKind;
  media?: MessageMedia;
}

export interface SendAttachmentInput {
  conversationId: string;
  file: File | Blob;
  filename: string;
  kind: "image" | "file" | "voice";
  durationSeconds?: number;
  replyToId?: string;
}

export interface SearchResult {
  conversationId: string;
  conversationName: string;
  messageId: string;
  snippet: string;
  timestamp: string;
}

export type Unsubscribe = () => void;

export interface RegisterAccountInput {
  token: string;
  username: string;
  password: string;
  displayName?: string;
}

export interface LoginAccountInput {
  username: string;
  password: string;
}

export interface MatrixDeviceInfo {
  deviceId: string;
  displayName?: string;
  lastSeenIp?: string;
  lastSeenTs?: number;
  current: boolean;
}

export interface VerificationState {
  status:
    | "idle"
    | "requested"
    | "ready"
    | "sas"
    | "confirming"
    | "done"
    | "cancelled"
    | "error";
  deviceId?: string;
  emoji?: Array<[string, string]>;
  error?: string;
}

export interface AccountCapabilities {
  attachments: boolean;
  voice: boolean;
  push: boolean;
  recovery: boolean;
  deviceVerification: boolean;
}

export interface MessagingPort {
  init?(): Promise<void>;
  isAuthenticated?(): boolean;
  hasRecovery?(): Promise<boolean>;
  hasAccountRecovery?(): Promise<boolean>;
  restoreRecoveryKey?(recoveryKey: string): Promise<void>;
  configurePreferences?(prefs: { readReceipts: boolean; typingIndicators: boolean }): void;
  enablePush?(): Promise<void>;
  disablePush?(): Promise<void>;
  listDevices?(): Promise<MatrixDeviceInfo[]>;
  revokeDevice?(deviceId: string): Promise<void>;
  startVerification?(deviceId: string): Promise<void>;
  acceptVerification?(): Promise<void>;
  getVerificationState?(): VerificationState;
  subscribeVerification?(listener: (state: VerificationState) => void): () => void;
  confirmVerification?(): Promise<void>;
  mismatchVerification?(): void;
  cancelVerification?(): void;
  setMuted?(roomId: string, muted: boolean): Promise<void>;
  setTyping?(conversationId: string, typing: boolean): void;
  getDisplayName?(): Promise<string | undefined>;
  getSnapshot(): MessagingSnapshot;
  subscribe(listener: () => void): Unsubscribe;
  sendMessage(input: SendMessageInput): Promise<void>;
  retryMessage(messageId: string): Promise<void>;
  setOnline(online: boolean): void;
  markRead(conversationId: string): void;
  toggleReaction(messageId: string, emoji: string): void;
  editMessage(messageId: string, body: string): Promise<void>;
  deleteMessage(messageId: string): Promise<void>;
  search(query: string): SearchResult[];
  resetLocalData?(): Promise<void>;
  registerAccount?(input: RegisterAccountInput): Promise<{ recoveryKey?: string; recoveryError?: string }>;
  loginAccount?(input: LoginAccountInput): Promise<void>;
  logout?(): Promise<void>;
  joinRoom?(roomId: string): Promise<void>;
  sendAttachment?(input: SendAttachmentInput): Promise<void>;
  loadMedia?(messageId: string): Promise<string | null>;
  setDisplayName?(name: string): Promise<void>;
  setupRecovery?(password: string): Promise<string>;
  capabilities?: AccountCapabilities;
  destroy?(): void;
}
