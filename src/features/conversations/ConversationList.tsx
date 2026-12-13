import { useApp } from "../../core/settings/AppProvider";
import { InstallCard } from "../install/InstallCard";
import { ConversationRow } from "./ConversationRow";

export function ConversationList({
  variant = "page",
}: {
  variant?: "page" | "sidebar";
}) {
  const { snapshot } = useApp();
  const isPage = variant === "page";

  return (
    <section
      aria-label="Conversations"
      className={isPage ? "mx-auto w-full max-w-2xl px-5 pb-8 lg:hidden" : ""}
    >
      {isPage ? (
        <div className="pt-8">
          <p className="font-mono text-[10px] tracking-[0.12em] text-muted">
            Invitation-only · 4 members
          </p>
          <h1 className="mt-2 text-[38px] font-semibold leading-[0.95] tracking-[-0.055em] text-ink">
            The table
          </h1>
          <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-secondary">
            A quiet place for the four of you. Messages stay close.
          </p>
          <div className="mt-6">
            <InstallCard compact />
          </div>
        </div>
      ) : null}

      <div className={isPage ? "mt-7 border-t border-line" : "border-t border-line"}>
        {snapshot.conversations.map((conversation) => (
          <ConversationRow key={conversation.id} conversation={conversation} />
        ))}
      </div>

      {isPage ? (
        <p className="mt-6 font-mono text-[10px] leading-relaxed tracking-[0.04em] text-muted">
          {snapshot.simulated
            ? "Synthetic conversation. Nothing here is encrypted or sent."
            : "Synced from your private homeserver. Message content is end-to-end encrypted."}
        </p>
      ) : null}
    </section>
  );
}
