import { Link } from "react-router-dom";
import { SealMark } from "../../components/SealMark";

export function DesktopWelcome() {
  return (
    <div className="grid h-dvh place-items-center px-10">
      <div className="max-w-md">
        <SealMark className="mb-7 size-12" />
        <p className="font-mono text-[10px] tracking-[0.12em] text-muted">
          The Family Table
        </p>
        <h1 className="mt-3 text-[44px] font-semibold leading-[0.95] tracking-[-0.055em] text-ink">
          The table is quiet.
        </h1>
        <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-secondary">
          Choose a conversation, or leave a note for everyone. There is no feed
          here, and nothing is asking for your attention.
        </p>
        <Link
          to="/chat/family"
          className="mt-7 inline-flex min-h-11 items-center rounded-full bg-accent-fill px-5 py-2.5 text-[13px] font-semibold text-accent-ink"
        >
          Open the family table
        </Link>
      </div>
    </div>
  );
}
