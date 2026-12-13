import "server-only";
import { getAnthropic, REWRITE_MODEL } from "@/lib/rag/llm";
import type { ChatTurn } from "@/lib/types";

const SYSTEM_PROMPT =
  "You rewrite a resident's question about Maryland state services into one short, standalone search query. " +
  "Use the earlier conversation only to resolve references like 'it' or 'that'. " +
  "Output only the search query: no answer, no quotes, no explanation.";

export async function rewriteQuery(question: string, history: ChatTurn[]): Promise<string> {
  const recent = history
    .slice(-4)
    .map((t) => `${t.role === "user" ? "Resident" : "Assistant"}: ${t.content}`)
    .join("\n");
  const prompt = `${recent ? `Conversation so far:\n${recent}\n\n` : ""}New question: ${question}`;

  try {
    const response = await getAnthropic().messages.create(
      {
        model: REWRITE_MODEL,
        max_tokens: 100,
        thinking: { type: "disabled" },
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: prompt }],
      },
      // A slow rewrite should fall back to the original question, not stall the chat.
      { timeout: 3000, maxRetries: 0 }
    );
    const block = response.content.find((b) => b.type === "text");
    const text = block?.type === "text" ? block.text.trim() : "";
    return text || question;
  } catch {
    return question;
  }
}
