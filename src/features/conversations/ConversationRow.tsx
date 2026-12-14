import { BellOff, Pin } from "lucide-react";
import { Link } from "react-router-dom";
import { ConversationMark } from "../../components/Monogram";
import { cn } from "../../core/utils/cn";
import { formatTime } from "../../core/utils/format";
import type { Conversation } from "../../core/messaging/types";

export function ConversationRow({
  conversation,
  active = false,
  onOpen,
}: {
  conversation: Conversation;
  active?: boolean;
  onOpen?: () => void;
}) {
  return (
    <Link
      to={`/chat/${conversation.id}`}
      onClick={onOpen}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex min-h-[76px] items-center gap-3.5 border-b border-line px-1 py-3.5 transition-colors",
        active ? "bg-raised/60" : "hover:bg-raised/30",
      )}
    >
      <ConversationMark members={conversation.members} tone={conversation.tone} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span
            className={cn(
              "truncate text-[15px] tracking-[-0.01em]",
              conversation.unread > 0 ? "font-semibold text-ink" : "font-medium text-ink",
            )}
          >
            {conversation.name}
          </span>
          <span className="shrink-0 font-mono text-[10px] text-muted">
            {formatTime(conversation.lastAt)}
          </span>
        </span>
        <span className="mt-1 flex items-center justify-between gap-3">
          <span
            className={cn(
              "truncate text-[13px]",
              conversation.invite
                ? "text-accent"
                : conversation.unread > 0
                  ? "text-secondary"
                  : "text-muted",
            )}
          >
            {conversation.invite ? "Invitation to join" : conversation.lastMessage}
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            {conversation.pinned ? (
              <Pin size={12} className="text-muted" aria-label="Pinned" />
            ) : null}
            {conversation.muted ? (
              <BellOff size={12} className="text-muted" aria-label="Muted" />
            ) : null}
            {conversation.unread > 0 ? (
              <span className="grid min-w-5 place-items-center rounded-full bg-accent-wash px-1.5 py-0.5 font-mono text-[10px] font-semibold text-accent">
                {conversation.unread}
              </span>
            ) : null}
          </span>
        </span>
      </span>
    </Link>
  );
}
