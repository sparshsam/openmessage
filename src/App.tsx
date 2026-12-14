import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { UpdatePrompt } from "./components/UpdatePrompt";
import { AppProvider } from "./core/settings/AppProvider";
import { SignIn } from "./features/auth/SignIn";
import { ChatView } from "./features/chat/ChatView";
import { Onboarding } from "./features/onboarding/Onboarding";
import { SearchView } from "./features/search/SearchView";
import { SettingsView } from "./features/settings/SettingsView";
import { ChatsIndex } from "./features/shell/ChatsIndex";
import { ShellLayout } from "./features/shell/ShellLayout";

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Routes>
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/signin" element={<SignIn />} />
          <Route element={<ShellLayout />}>
            <Route path="/" element={<Navigate to="/chats" replace />} />
            <Route path="/chats" element={<ChatsIndex />} />
            <Route path="/chat/:conversationId" element={<ChatView />} />
            <Route path="/search" element={<SearchView />} />
            <Route path="/settings" element={<SettingsView />} />
          </Route>
          <Route path="*" element={<Navigate to="/chats" replace />} />
        </Routes>
        <UpdatePrompt />
      </AppProvider>
    </BrowserRouter>
  );
}
