import type { Message } from "./types";

const SENDER_BREAK_MS = 5 * 60 * 1000;

export function dayKey(iso: string): string {
  const date = new Date(iso);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export interface MessageGroup {
  key: string;
  messages: Message[];
}

export function groupMessagesByDay(messages: Message[]): MessageGroup[] {
  const groups: MessageGroup[] = [];

  for (const message of messages) {
    const key = dayKey(message.timestamp);
    const current = groups.at(-1);
    if (current?.key === key) {
      current.messages.push(message);
    } else {
      groups.push({ key, messages: [message] });
    }
  }

  return groups;
}

export function shouldShowSender(
  previous: Message | undefined,
  current: Message,
): boolean {
  if (!previous) return true;
  if (previous.senderId !== current.senderId) return true;
  if (dayKey(previous.timestamp) !== dayKey(current.timestamp)) return true;

  return (
    new Date(current.timestamp).getTime() -
      new Date(previous.timestamp).getTime() >
    SENDER_BREAK_MS
  );
}
