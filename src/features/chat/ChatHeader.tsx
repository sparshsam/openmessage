import { Bell, BellOff, ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { ConnectionDot, ModeBadge } from "../../components/Badges";
import { ConversationMark } from "../../components/Monogram";
import type { Conversation, ConnectionState } from "../../core/messaging/types";
import { useApp } from "../../core/settings/AppProvider";

export function ChatHeader({
  conversation,
  connection,
}: {
  conversation: Conversation;
  connection: ConnectionState;
}) {
  const { adapter } = useApp();
  const subtitle =
    conversation.kind === "group"
      ? `${conversation.members.length} people`
      : conversation.description ?? "Private conversation";

  return (
    <header className="safe-top sticky top-0 z-20 border-b border-line bg-canvas/92 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[820px] items-center gap-3 px-4 py-3 lg:px-8">
        <Link
          to="/chats"
          aria-label="Back to conversations"
          className="grid size-10 shrink-0 place-items-center rounded-full text-secondary hover:bg-raised hover:text-ink lg:hidden"
        >
          <ChevronLeft size={21} aria-hidden="true" />
        </Link>

        <ConversationMark
          members={conversation.members}
          tone={conversation.tone}
          size="sm"
        />

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[16px] font-semibold tracking-[-0.02em] text-ink">
            {conversation.name}
          </h1>
          <p className="mt-0.5 truncate text-[11px] text-muted">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void adapter.setMuted?.(conversation.id, !conversation.muted);
            }}
            aria-label={conversation.muted ? "Unmute conversation" : "Mute conversation"}
            title={conversation.muted ? "Unmute conversation" : "Mute conversation"}
            className="grid size-10 place-items-center rounded-full text-muted hover:bg-raised hover:text-ink"
          >
            {conversation.muted ? (
              <BellOff size={16} aria-hidden="true" />
            ) : (
              <Bell size={16} aria-hidden="true" />
            )}
          </button>
          <span className="hidden sm:inline-flex">
            <ConnectionDot connection={connection} />
          </span>
          <ModeBadge />
        </div>
      </div>
    </header>
  );
}
