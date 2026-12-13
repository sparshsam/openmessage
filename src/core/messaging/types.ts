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

export interface MessageMedia {
  alt: string;
  durationSeconds?: number;
  width?: number;
  height?: number;
  filename?: string;
  sizeLabel?: string;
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

export interface SearchResult {
  conversationId: string;
  conversationName: string;
  messageId: string;
  snippet: string;
  timestamp: string;
}

export type Unsubscribe = () => void;

export interface MessagingPort {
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
  destroy?(): void;
}
