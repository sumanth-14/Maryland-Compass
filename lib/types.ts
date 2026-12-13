import type { CrisisKind } from "@/lib/safety/crisis";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  message: string;
  conversationId?: string;
  sessionToken?: string;
}

export interface SourceCard {
  n: number;
  title: string;
  url: string;
  snippet: string;
  score: number;
}

export interface RetrievedChunk {
  chunkId: string;
  documentId: string;
  title: string;
  url: string;
  heading: string | null;
  text: string;
  similarity: number;
  score: number;
}

export type SseEvent =
  | { event: "crisis"; data: { kinds: CrisisKind[] } }
  | { event: "status"; data: { message: string } }
  | { event: "token"; data: { text: string } }
  | { event: "sources"; data: { sources: SourceCard[] } }
  | { event: "done"; data: { messageId: string; conversationId: string; sessionToken: string } }
  | { event: "error"; data: { message: string } };
