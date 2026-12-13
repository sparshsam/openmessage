import { useEffect, useRef } from "react";
import {
  groupMessagesByDay,
  shouldShowSender,
} from "../../core/messaging/grouping";
import type { Message } from "../../core/messaging/types";
import { formatDayLabel } from "../../core/utils/format";
import { MessageItem } from "./MessageItem";

export function MessageList({
  messages,
  onReply,
  onReact,
  onRetry,
  onEdit,
  onDelete,
}: {
  messages: Message[];
  onReply: (message: Message) => void;
  onReact: (message: Message) => void;
  onRetry: (message: Message) => void;
  onEdit: (message: Message, body: string) => void;
  onDelete: (message: Message) => void;
}) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  if (messages.length === 0) {
    return (
      <div className="grid min-h-full place-items-center px-8 py-16 text-center">
        <div className="max-w-xs">
          <p className="text-[19px] font-medium tracking-[-0.02em] text-ink">
            No messages yet.
          </p>
          <p className="mt-2 text-[14px] leading-relaxed text-secondary">
            Start with something small.
          </p>
        </div>
      </div>
    );
  }

  const groups = withSenderFlags(messages);

  return (
    <div
      role="log"
      aria-label="Messages"
      aria-live="polite"
      className="mx-auto w-full max-w-[820px] px-4 pb-6 pt-2 lg:px-8"
    >
      {groups.map((group) => (
        <section key={group.key} aria-label={formatDayLabel(`${group.key}T12:00:00`)}>
          <div className="my-6 flex items-center gap-3 first:mt-2">
            <span className="font-mono text-[10px] tracking-[0.1em] text-muted">
              {formatDayLabel(`${group.key}T12:00:00`)}
            </span>
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
          </div>
          <div className="space-y-4">
            {group.items.map(({ message, showSender }) => (
              <MessageItem
                key={message.id}
                message={message}
                showSender={showSender}
                onReply={onReply}
                onReact={onReact}
                onRetry={onRetry}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        </section>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}

function withSenderFlags(messages: Message[]) {
  let previous: Message | undefined;
  return groupMessagesByDay(messages).map((group) => ({
    ...group,
    items: group.messages.map((message) => {
      const showSender = shouldShowSender(previous, message);
      previous = message;
      return { message, showSender };
    }),
  }));
}
