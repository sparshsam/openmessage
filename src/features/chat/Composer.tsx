import { Image, Paperclip, Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Message } from "../../core/messaging/types";
import { SealButton } from "../../components/SealButton";
import { useApp } from "../../core/settings/AppProvider";
import { cn } from "../../core/utils/cn";

export type AttachmentKind = "image" | "file" | "voice";

export function Composer({
  conversationId,
  conversationName,
  replyTo,
  onCancelReply,
  onSend,
  onSendAttachment,
  onSendFile,
  realAttachments,
  offline,
}: {
  conversationId: string;
  conversationName: string;
  replyTo: Message | null;
  onCancelReply: () => void;
  onSend: (body: string) => void;
  onSendAttachment: (kind: AttachmentKind) => void;
  onSendFile?: (
    file: File,
    kind: "image" | "file" | "voice",
    durationSeconds?: number,
  ) => void;
  realAttachments: boolean;
  offline: boolean;
}) {
  const { settings, adapter } = useApp();
  const attachmentsEnabled = adapter.capabilities?.attachments ?? true;
  const voiceEnabled = adapter.capabilities?.voice ?? true;
  const [body, setBody] = useState("");
  const [attachmentsOpen, setAttachmentsOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordError, setRecordError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 132)}px`;
  }, [body]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      recorderRef.current?.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    if (!adapter.setTyping || !settings.typingIndicators) return;
    if (body.trim()) {
      adapter.setTyping(conversationId, true);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        adapter.setTyping?.(conversationId, false);
      }, 3500);
    } else {
      adapter.setTyping(conversationId, false);
    }
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, [adapter, body, conversationId, settings.typingIndicators]);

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
    if (realAttachments) {
      if (kind === "image") imageInputRef.current?.click();
      else if (kind === "file") fileInputRef.current?.click();
      else void toggleRecording();
    } else {
      onSendAttachment(kind);
    }
    setAttachmentsOpen(false);
  }

  function pickFile(input: HTMLInputElement, kind: "image" | "file") {
    const file = input.files?.[0];
    input.value = "";
    if (file) onSendFile?.(file, kind);
  }

  async function toggleRecording() {
    setRecordError("");
    if (recording) {
      recorderRef.current?.stop();
      return;
    }
    if (!realAttachments) {
      onSendAttachment("voice");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setRecordError("Voice recording is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const duration = Math.max(
          1,
          Math.round((Date.now() - startedRef.current) / 1000),
        );
        const type = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type });
        const file = new File([blob], "voice-note.webm", { type });
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        recorderRef.current = null;
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = null;
        setRecording(false);
        setRecordSeconds(0);
        onSendFile?.(file, "voice", duration);
      };
      recorder.start();
      startedRef.current = Date.now();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordSeconds(
          Math.floor((Date.now() - startedRef.current) / 1000),
        );
      }, 250);
    } catch {
      setRecordError("Microphone permission was not granted.");
    }
  }

  return (
    <div className="border-t border-line bg-canvas px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3">
      {offline ? (
        <p className="mx-auto mb-2 max-w-[820px] font-mono text-[10px] text-muted">
          Offline. Text messages are saved on this device and sent when you reconnect.
        </p>
      ) : null}

      {recordError ? (
        <p className="mx-auto mb-2 max-w-[820px] text-[11px] text-danger">
          {recordError}
        </p>
      ) : null}

      {recording ? (
        <p className="mx-auto mb-2 max-w-[820px] font-mono text-[10px] text-accent">
          Recording {Math.floor(recordSeconds / 60)}:
          {String(recordSeconds % 60).padStart(2, "0")} · tap the seal to send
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
          {!realAttachments ? (
            <AttachmentButton
              icon={Plus}
              label="Voice note"
              onClick={() => choose("voice")}
            />
          ) : null}
          {!realAttachments ? (
            <span className="self-center font-mono text-[9px] tracking-[0.1em] text-muted">
              Demo
            </span>
          ) : null}
        </div>
      ) : null}

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="Choose a photo"
        onChange={(event) => pickFile(event.currentTarget, "image")}
      />
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        aria-label="Choose a file"
        onChange={(event) => pickFile(event.currentTarget, "file")}
      />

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
            mode={recording ? "stop" : "voice"}
            onClick={() => void toggleRecording()}
            label={recording ? "Stop recording and send" : "Record a voice note"}
          />
        ) : (
          <SealButton
            mode="voice"
            disabled
            onClick={() => undefined}
            label="Voice messages are not available"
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
