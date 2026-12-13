import { ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { ConnectionDot, SimulatedBadge } from "../../components/Badges";
import { ConversationMark } from "../../components/Monogram";
import type { Conversation, ConnectionState } from "../../core/messaging/types";

export function ChatHeader({
  conversation,
  connection,
}: {
  conversation: Conversation;
  connection: ConnectionState;
}) {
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
          <span className="hidden sm:inline-flex">
            <ConnectionDot connection={connection} />
          </span>
          <SimulatedBadge />
        </div>
      </div>
    </header>
  );
}
