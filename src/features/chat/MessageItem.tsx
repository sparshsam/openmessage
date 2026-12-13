import {
  Check,
  CheckCheck,
  MoreHorizontal,
  Pencil,
  Reply,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { buttonStyles } from "../../components/Button";
import { deliveryLabel } from "../../core/messaging/delivery";
import type { Message } from "../../core/messaging/types";
import { cn } from "../../core/utils/cn";
import { formatTime } from "../../core/utils/format";
import { MediaPreview } from "./MediaPreview";

export function MessageItem({
  message,
  showSender,
  onReply,
  onReact,
  onRetry,
  onEdit,
  onDelete,
}: {
  message: Message;
  showSender: boolean;
  onReply: (message: Message) => void;
  onReact: (message: Message) => void;
  onRetry: (message: Message) => void;
  onEdit: (message: Message, body: string) => void;
  onDelete: (message: Message) => void;
}) {
  const [actionsOpen, setActionsOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.body);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (message.kind === "system") {
    return (
      <div className="message-in py-2 text-center">
        <span className="font-mono text-[10px] tracking-[0.04em] text-muted">
          {message.body}
        </span>
      </div>
    );
  }

  const mine = message.mine;

  return (
    <article
      className={cn("message-in group flex flex-col", mine ? "items-end" : "items-start")}
      aria-label={`${message.senderName}, ${formatTime(message.timestamp)}`}
    >
      {showSender && !mine ? (
        <p className="mb-1.5 pl-1 text-[12px] font-medium text-secondary">
          {message.senderName}
        </p>
      ) : null}

      <div
        className={cn(
          "max-w-[86%] rounded-[20px] px-4 py-3 sm:max-w-[78%]",
          mine
            ? "rounded-br-[7px] border border-accent/25 bg-accent-wash"
            : "rounded-bl-[7px] border border-line bg-surface",
          message.deleted && "italic",
        )}
      >
        {message.replyTo ? (
          <div className="mb-2 border-l-2 border-accent/60 pl-3">
            <p className="text-[11px] font-medium text-secondary">
              {message.replyTo.senderName}
            </p>
            <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-muted">
              {message.replyTo.excerpt}
            </p>
          </div>
        ) : null}

        {message.deleted ? (
          <p className="text-[14px] text-muted">Message deleted</p>
        ) : editing ? (
          <div className="w-[min(62vw,360px)]">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              rows={3}
              aria-label="Edit message"
              className="w-full resize-none rounded-[12px] border border-line bg-canvas px-3 py-2 text-[14px] leading-relaxed text-ink outline-none focus:border-accent"
            />
            <div className="mt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDraft(message.body);
                  setEditing(false);
                }}
                className="min-h-9 rounded-full px-3 text-[12px] text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onEdit(message, draft);
                  setEditing(false);
                }}
                className={buttonStyles("primary", "sm")}
              >
                Save
              </button>
            </div>
          </div>
        ) : (
          <>
            {message.body ? (
              <p className="whitespace-pre-wrap break-words text-[15px] leading-[1.5] text-ink">
                {message.body}
              </p>
            ) : null}
            <MediaPreview message={message} />
          </>
        )}

        {message.reactions.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {message.reactions.map((reaction) => (
              <button
                key={reaction.emoji}
                type="button"
                onClick={() => onReact(message)}
                aria-pressed={reaction.mine}
                aria-label={`${reaction.emoji} reaction, ${reaction.count}`}
                className={cn(
                  "inline-flex min-h-8 items-center gap-1 rounded-full border px-2.5 text-[12px]",
                  reaction.mine
                    ? "border-accent/40 bg-accent-wash text-ink"
                    : "border-line bg-canvas/40 text-secondary",
                )}
              >
                <span aria-hidden="true">{reaction.emoji}</span>
                <span className="font-mono text-[10px]">{reaction.count}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div
        className={cn(
          "mt-1.5 flex min-h-6 items-center gap-2 pl-1 text-[10px] text-muted",
          mine && "pr-1",
        )}
      >
        <span className="font-mono">{formatTime(message.timestamp)}</span>
        {message.edited ? <span>edited</span> : null}
        {mine ? <DeliveryStatus message={message} onRetry={onRetry} /> : null}
        {!message.deleted ? (
          <button
            type="button"
            onClick={() => setActionsOpen((value) => !value)}
            aria-expanded={actionsOpen}
            aria-label="Message actions"
            className="grid size-7 place-items-center rounded-full text-muted opacity-100 hover:bg-raised hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
          >
            <MoreHorizontal size={14} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {actionsOpen ? (
        <div
          className={cn(
            "mt-1 flex flex-wrap items-center gap-1 rounded-[14px] border border-line bg-surface p-1",
            mine ? "justify-end" : "justify-start",
          )}
        >
          <Action
            onClick={() => onReply(message)}
            icon={<Reply size={14} aria-hidden="true" />}
            label="Reply"
          />
          <Action
            onClick={() => onReact(message)}
            icon={<span aria-hidden="true">♥</span>}
            label="React"
          />
          {mine ? (
            <Action
              onClick={() => {
                setDraft(message.body);
                setEditing(true);
                setActionsOpen(false);
              }}
              icon={<Pencil size={14} aria-hidden="true" />}
              label="Edit"
            />
          ) : null}
          {mine ? (
            <Action
              onClick={() => setConfirmDelete(true)}
              icon={<Trash2 size={14} aria-hidden="true" />}
              label="Delete"
              danger
            />
          ) : null}
        </div>
      ) : null}

      {confirmDelete ? (
        <div className="mt-1 flex items-center gap-2 text-[12px] text-secondary">
          <span>Delete this message?</span>
          <button
            type="button"
            onClick={() => setConfirmDelete(false)}
            className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-muted hover:text-ink"
          >
            <X size={13} aria-hidden="true" /> Keep
          </button>
          <button
            type="button"
            onClick={() => {
              onDelete(message);
              setConfirmDelete(false);
              setActionsOpen(false);
            }}
            className="inline-flex min-h-8 items-center gap-1 rounded-full bg-danger/10 px-2 text-danger"
          >
            <Trash2 size={13} aria-hidden="true" /> Delete
          </button>
        </div>
      ) : null}
    </article>
  );
}

function DeliveryStatus({
  message,
  onRetry,
}: {
  message: Message;
  onRetry: (message: Message) => void;
}) {
  if (message.state === "failed") {
    return (
      <span className="inline-flex items-center gap-1 text-danger">
        Not sent
        <button
          type="button"
          onClick={() => onRetry(message)}
          className="inline-flex min-h-7 items-center gap-1 rounded-full px-1.5 hover:bg-raised"
        >
          <RotateCcw size={11} aria-hidden="true" /> Retry
        </button>
      </span>
    );
  }

  const Icon = message.state === "read" ? CheckCheck : Check;
  return (
    <span className="inline-flex items-center gap-1">
      <Icon size={12} aria-hidden="true" />
      {deliveryLabel(message.state)}
    </span>
  );
}

function Action({
  onClick,
  icon,
  label,
  danger,
}: {
  onClick: () => void;
  icon: ReactNode;
  label: string;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 rounded-full px-2.5 text-[12px]",
        danger
          ? "text-danger hover:bg-danger/10"
          : "text-secondary hover:bg-raised hover:text-ink",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
