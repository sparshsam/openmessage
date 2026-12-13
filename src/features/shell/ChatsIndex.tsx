import { ConversationList } from "../conversations/ConversationList";
import { DesktopWelcome } from "./DesktopWelcome";

export function ChatsIndex() {
  return (
    <>
      <ConversationList />
      <div className="hidden lg:block">
        <DesktopWelcome />
      </div>
    </>
  );
}
