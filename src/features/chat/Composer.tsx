import { Image, Paperclip, Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Message } from "../../core/messaging/types";
import { SealButton } from "../../components/SealButton";
import { useApp } from "../../core/settings/AppProvider";
import { cn } from "../../core/utils/cn";

export type AttachmentKind = "image" | "file" | "voice";

export function Composer({
  conversationName,
  replyTo,
  onCancelReply,
  onSend,
  onSendAttachment,
  offline,
}: {
  conversationName: string;
  replyTo: Message | null;
  onCancelReply: () => void;
  onSend: (body: string) => void;
  onSendAttachment: (kind: AttachmentKind) => void;
  offline: boolean;
}) {
  const { settings, adapter } = useApp();
  const attachmentsEnabled = adapter.capabilities?.attachments ?? true;
  const voiceEnabled = adapter.capabilities?.voice ?? true;
  const [body, setBody] = useState("");
  const [attachmentsOpen, setAttachmentsOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 132)}px`;
  }, [body]);

  function send() {
    const trimmed = body.trim();
    if (!trimmed) return;
    if (settings.haptics && "vibrate" in navigator) {
      navigator.vibrate(8);
    }
    onSend(trimmed);
    setBody("");
  }

  function choose(kind: AttachmentKind) {
    onSendAttachment(kind);
    setAttachmentsOpen(false);
  }

  return (
    <div className="border-t border-line bg-canvas px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3">
      {offline ? (
        <p className="mx-auto mb-2 max-w-[820px] font-mono text-[10px] text-muted">
          Offline. Messages are saved on this device and sent when you reconnect.
        </p>
      ) : null}

      {replyTo ? (
        <div className="mx-auto mb-2 flex max-w-[820px] items-start gap-3 rounded-[12px] border-l-2 border-accent bg-surface px-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium text-secondary">
              Replying to {replyTo.senderName}
            </p>
            <p className="mt-0.5 truncate text-[12px] text-muted">{replyTo.body}</p>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            aria-label="Cancel reply"
            className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-raised hover:text-ink"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {attachmentsOpen ? (
        <div className="mx-auto mb-2 flex max-w-[820px] flex-wrap gap-2">
          <AttachmentButton icon={Image} label="Photo" onClick={() => choose("image")} />
          <AttachmentButton icon={Paperclip} label="File" onClick={() => choose("file")} />
          <AttachmentButton
            icon={Plus}
            label="Voice note"
            onClick={() => choose("voice")}
          />
          <span className="self-center font-mono text-[9px] tracking-[0.1em] text-muted">
            Demo
          </span>
        </div>
      ) : null}

      <div className="mx-auto flex w-full max-w-[820px] items-end gap-2 rounded-[24px] border border-line bg-surface p-1.5 pl-2">
        {attachmentsEnabled ? (
          <button
            type="button"
            onClick={() => setAttachmentsOpen((value) => !value)}
            aria-expanded={attachmentsOpen}
            aria-label="Add an attachment"
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-full text-secondary transition-colors hover:bg-raised hover:text-ink",
              attachmentsOpen && "bg-raised text-ink",
            )}
          >
            <Plus
              size={19}
              aria-hidden="true"
              className={cn("transition-transform", attachmentsOpen && "rotate-45")}
            />
          </button>
        ) : null}

        <label className="sr-only" htmlFor="message-composer">
          Write to {conversationName}
        </label>
        <textarea
          id="message-composer"
          ref={textareaRef}
          value={body}
          rows={1}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
          placeholder={`Write to ${conversationName}…`}
          className="max-h-[132px] min-h-[40px] flex-1 resize-none bg-transparent px-1 py-2.5 text-[15px] leading-[1.45] text-ink placeholder:text-muted focus:outline-none"
        />

        {body.trim() ? (
          <SealButton mode="send" onClick={send} />
        ) : voiceEnabled ? (
          <SealButton
            mode="voice"
            onClick={() => choose("voice")}
            label="Record a voice note"
          />
        ) : (
          <SealButton
            mode="voice"
            disabled
            onClick={() => undefined}
            label="Encrypted voice messages are not available yet"
          />
        )}
      </div>
    </div>
  );
}

function AttachmentButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Image;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-[12px] font-medium text-ink hover:bg-raised"
    >
      <Icon size={15} aria-hidden="true" />
      {label}
    </button>
  );
}
