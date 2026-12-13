import "server-only";
import { randomBytes } from "node:crypto";
import { createServerClient } from "@/lib/supabase/server";
import type { ChatTurn, SourceCard } from "@/lib/types";

export async function startConversation(): Promise<{ conversationId: string; sessionToken: string }> {
  const sessionToken = randomBytes(24).toString("base64url");
  const { data, error } = await createServerClient()
    .from("conversations")
    .insert({ session_token: sessionToken })
    .select("id")
    .single();
  if (error) throw new Error(`startConversation failed: ${error.message}`);
  return { conversationId: data.id as string, sessionToken };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function verifyConversation(conversationId: string, sessionToken: string): Promise<boolean> {
  // A malformed id can never match; anything else going wrong is a server fault, not a "no".
  if (!UUID.test(conversationId)) return false;
  const { data, error } = await createServerClient()
    .from("conversations")
    .select("id")
    .eq("id", conversationId)
    .eq("session_token", sessionToken)
    .maybeSingle();
  if (error) throw new Error(`verifyConversation failed: ${error.message}`);
  return data !== null;
}

export async function loadHistory(conversationId: string, limit = 6): Promise<ChatTurn[]> {
  const { data, error } = await createServerClient()
    .from("messages")
    .select("role, content")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`loadHistory failed: ${error.message}`);
  // Earlier [n] markers point at an earlier turn's numbering; the model must not echo them.
  const turns = (data as ChatTurn[]).reverse().map((t) =>
    t.role === "assistant" ? { ...t, content: t.content.replace(/\s*\[\d+\]/g, "") } : t
  );
  // The window can start mid-exchange (or after a failed turn); the API rejects a leading assistant turn.
  while (turns[0]?.role === "assistant") turns.shift();
  return turns;
}

export async function saveMessage(
  conversationId: string,
  role: "user" | "assistant",
  content: string
): Promise<string> {
  const { data, error } = await createServerClient()
    .from("messages")
    .insert({ conversation_id: conversationId, role, content })
    .select("id")
    .single();
  if (error) throw new Error(`saveMessage failed: ${error.message}`);
  return data.id as string;
}

export async function saveSources(
  messageId: string,
  rows: Array<SourceCard & { chunkId: string }>
): Promise<void> {
  if (rows.length === 0) return;
  const { error } = await createServerClient()
    .from("message_sources")
    .insert(
      rows.map((r) => ({
        message_id: messageId,
        chunk_id: r.chunkId,
        title: r.title,
        url: r.url,
        snippet: r.snippet,
        score: r.score,
      }))
    );
  if (error) throw new Error(`saveSources failed: ${error.message}`);
}
