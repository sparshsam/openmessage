import { MessageCircle, Search, Settings } from "lucide-react";
import { NavLink } from "react-router-dom";
import { SimulatedBadge } from "../../components/Badges";
import { ThemeToggle } from "../../components/ThemeToggle";
import { cn } from "../../core/utils/cn";
import { ConversationList } from "../conversations/ConversationList";

export function Sidebar() {
  return (
    <aside className="flex h-dvh flex-col border-r border-line bg-canvas">
      <div className="px-6 pb-5 pt-7">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[18px] font-black tracking-[-0.055em] text-ink">
            OPEN
          </span>
          <span className="text-[18px] font-light tracking-[-0.02em] text-secondary">
            Message
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="font-mono text-[10px] tracking-[0.12em] text-muted">
            Family Alpha
          </p>
          <SimulatedBadge />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4">
        <ConversationList variant="sidebar" />
      </div>

      <div className="border-t border-line p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <SidebarLink to="/search" label="Search" icon={Search} />
            <SidebarLink to="/settings" label="Settings" icon={Settings} />
            <SidebarLink to="/chats" label="Chats" icon={MessageCircle} />
          </div>
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}

function SidebarLink({
  to,
  label,
  icon: Icon,
}: {
  to: string;
  label: string;
  icon: typeof Search;
}) {
  return (
    <NavLink
      to={to}
      aria-label={label}
      title={label}
      className={({ isActive }) =>
        cn(
          "grid size-10 place-items-center rounded-full transition-colors",
          isActive
            ? "bg-raised text-ink"
            : "text-muted hover:bg-raised hover:text-ink",
        )
      }
    >
      <Icon size={17} aria-hidden="true" />
    </NavLink>
  );
}
