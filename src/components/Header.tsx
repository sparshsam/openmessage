import { Link } from "react-router-dom";
import { SimulatedBadge } from "./Badges";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  return (
    <header className="safe-top sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-md lg:hidden">
      <div className="flex items-center justify-between gap-3 px-5 py-3">
        <Link
          to="/chats"
          className="flex items-baseline gap-1.5"
          aria-label="OpenMessage conversations"
        >
          <span className="text-[16px] font-black tracking-[-0.05em] text-ink">
            OPEN
          </span>
          <span className="text-[16px] font-light tracking-[-0.02em] text-secondary">
            Message
          </span>
        </Link>
        <div className="flex items-center gap-1.5">
          <SimulatedBadge className="hidden min-[380px]:inline-flex" />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
