import type { Metadata } from "next";
import { ChatScreen } from "@/components/chat/ChatScreen";

export const metadata: Metadata = {
  title: "Ask a question · Maryland Compass",
};

export default function ChatPage() {
  return <ChatScreen />;
}
