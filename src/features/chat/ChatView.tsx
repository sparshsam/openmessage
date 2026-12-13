import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "../../components/Button";
import { useApp } from "../../core/settings/AppProvider";
import type { Message } from "../../core/messaging/types";
import { ChatHeader } from "./ChatHeader";
import { Composer, type AttachmentKind } from "./Composer";
import { MessageList } from "./MessageList";

export function ChatView() {
  const { conversationId = "" } = useParams();
  const { snapshot, adapter } = useApp();
  const conversation = snapshot.conversations.find(
    (item) => item.id === conversationId,
  );
  const messages = snapshot.messages[conversationId] ?? [];
  const [reply, setReply] = useState<{
    conversationId: string;
    message: Message;
  } | null>(null);
  const [joining, setJoining] = useState(false);
  const [attachmentError, setAttachmentError] = useState("");
  const replyTo =
    reply?.conversationId === conversationId ? reply.message : null;

  useEffect(() => {
    if (conversation) adapter.markRead(conversation.id);
  }, [adapter, conversation]);

  if (!conversation) {
    return (
      <div className="grid h-dvh place-items-center px-8 text-center">
        <div>
          <p className="text-[20px] font-medium text-ink">
            This conversation is not here.
          </p>
          <Link
            to="/chats"
            className="mt-4 inline-flex min-h-11 items-center rounded-full bg-raised px-5 text-[13px] font-semibold text-ink"
          >
            Back to conversations
          </Link>
        </div>
      </div>
    );
  }

  function send(body: string) {
    setAttachmentError("");
    void adapter
      .sendMessage({
        conversationId,
        body,
        replyToId: replyTo?.id,
      })
      .catch((error: unknown) => {
        setAttachmentError(
          error instanceof Error ? error.message : "Message could not be sent.",
        );
      });
    setReply(null);
  }

  function sendFile(
    file: File,
    kind: "image" | "file" | "voice",
    durationSeconds?: number,
  ) {
    if (!adapter.sendAttachment) return;
    setAttachmentError("");
    void adapter
      .sendAttachment({
        conversationId,
        file,
        filename: file.name || (kind === "voice" ? "voice-note.webm" : "attachment"),
        kind,
        durationSeconds,
        replyToId: replyTo?.id,
      })
      .catch((error: unknown) => {
        setAttachmentError(
          error instanceof Error ? error.message : "Attachment send failed.",
        );
      });
    setReply(null);
  }

  function sendAttachment(kind: AttachmentKind) {
    if (kind === "image") {
      void adapter.sendMessage({
        conversationId,
        body: "A photo",
        kind: "image",
        media: {
          alt: "A photo shared at the family table",
          width: 4,
          height: 3,
        },
        replyToId: replyTo?.id,
      });
    } else if (kind === "file") {
      void adapter.sendMessage({
        conversationId,
        body: "A file",
        kind: "file",
        media: {
          alt: "Attached file",
          filename: "family-note.txt",
          sizeLabel: "2 KB",
        },
        replyToId: replyTo?.id,
      });
    } else {
      void adapter.sendMessage({
        conversationId,
        body: "A voice note",
        kind: "voice",
        media: { alt: "Voice message", durationSeconds: 9 },
        replyToId: replyTo?.id,
      });
    }
    setReply(null);
  }

  if (conversation.invite) {
    return (
      <div className="flex h-dvh flex-col bg-canvas">
        <ChatHeader conversation={conversation} connection={snapshot.connection} />
        <div className="grid flex-1 place-items-center px-8 text-center">
          <div className="max-w-sm">
            <p className="font-mono text-[10px] tracking-[0.12em] text-muted">
              Invitation
            </p>
            <h2 className="mt-3 text-[30px] font-semibold leading-[0.98] tracking-[-0.05em] text-ink">
              Join {conversation.name}?
            </h2>
            <p className="mt-3 text-[14px] leading-relaxed text-secondary">
              The room is end-to-end encrypted. Your device will receive the
              room keys after you join.
            </p>
            <Button
              className="mt-6"
              disabled={joining}
              onClick={() => {
                if (!adapter.joinRoom) return;
                setJoining(true);
                void adapter
                  .joinRoom(conversation.id)
                  .finally(() => setJoining(false));
              }}
            >
              {joining ? "Joining…" : "Join the room"}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col bg-canvas">
      <ChatHeader
        conversation={conversation}
        connection={snapshot.connection}
      />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <MessageList
          messages={messages}
          onReply={(message) => setReply({ conversationId, message })}
          onReact={(message) => adapter.toggleReaction(message.id, "♥")}
          onRetry={(message) => void adapter.retryMessage(message.id)}
          onEdit={(message, body) => void adapter.editMessage(message.id, body)}
          onDelete={(message) => void adapter.deleteMessage(message.id)}
        />
      </div>
      {attachmentError ? (
        <p className="mx-auto w-full max-w-[820px] px-4 text-[11px] text-danger">
          {attachmentError}
        </p>
      ) : null}
      <Composer
        conversationId={conversation.id}
        conversationName={conversation.name}
        replyTo={replyTo}
        onCancelReply={() => setReply(null)}
        onSend={send}
        onSendAttachment={sendAttachment}
        onSendFile={sendFile}
        realAttachments={Boolean(adapter.sendAttachment)}
        offline={snapshot.connection === "offline"}
      />
    </div>
  );
}
