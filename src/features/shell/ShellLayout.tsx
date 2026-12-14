import { Navigate, Outlet, useLocation } from "react-router-dom";
import { BottomNav } from "../../components/BottomNav";
import { Header } from "../../components/Header";
import { useApp } from "../../core/settings/AppProvider";
import { cn } from "../../core/utils/cn";
import { Sidebar } from "./Sidebar";

export function ShellLayout() {
  const { onboarded } = useApp();
  const location = useLocation();

  if (!onboarded) {
    return <Navigate to="/onboarding" replace />;
  }

  const isChat = location.pathname.startsWith("/chat/");

  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[380px_minmax(0,1fr)]">
      <div className="hidden lg:block">
        <div className="sticky top-0">
          <Sidebar />
        </div>
      </div>
      <div className="min-w-0">
        {!isChat ? <Header /> : null}
        <main className={cn(!isChat && "pb-[72px] lg:pb-0")}>
          <Outlet />
        </main>
        {!isChat ? <BottomNav /> : null}
      </div>
    </div>
  );
}
