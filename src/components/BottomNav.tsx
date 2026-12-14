import { MessageCircle, Search, Settings } from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "../core/utils/cn";

const items = [
  { to: "/chats", label: "Chats", icon: MessageCircle },
  { to: "/search", label: "Search", icon: Search },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function BottomNav() {
  return (
    <nav
      aria-label="Primary"
      className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-canvas/95 backdrop-blur-md lg:hidden"
    >
      <div className="grid grid-cols-3">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                "relative flex min-h-[58px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                isActive ? "text-ink" : "text-muted hover:text-secondary",
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={cn(
                    "absolute top-0 h-[2px] w-8 rounded-full",
                    isActive ? "bg-accent" : "bg-transparent",
                  )}
                />
                <Icon size={20} strokeWidth={isActive ? 2.1 : 1.7} aria-hidden="true" />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
