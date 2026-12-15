import "server-only";
import { getAnthropic, REWRITE_MODEL } from "@/lib/rag/llm";
import { ungroundedReferences } from "@/lib/rag/grounding";
import type { ChatTurn } from "@/lib/types";

export const GENERAL_NOTE =
  "This comes from general knowledge, not from an official Maryland page, so please double-check it.";

export const GENERAL_SYSTEM_PROMPT = [
  "You answer short factual questions about the U.S. state of Maryland from general knowledge: geography, counties and county seats, which county a town is in, the state capital, symbols, and settled history.",
  "Answer in one to three short, plain sentences.",
  "Reply with exactly REFER (nothing else) when the question is not about Maryland, or is about any state service, benefit, license, fee, price, deadline, date, eligibility, rule, law, form, office, opening hours, phone number or web address, or about current events or who currently holds a job, or when you are not confident.",
  "Never write a web address, phone number or dollar amount.",
].join(" ");

const MAX_CHARS = 600;

/** A short, labeled-by-the-caller answer to a stable Maryland fact, or null when the question should be referred. */
export async function answerFromGeneralKnowledge(question: string, history: ChatTurn[]): Promise<string | null> {
  const recent = history
    .slice(-4)
    .map((t) => `${t.role === "user" ? "Resident" : "Assistant"}: ${t.content}`)
    .join("\n");
  const prompt = `${recent ? `Conversation so far:\n${recent}\n\n` : ""}Question: ${question}`;
  try {
    const response = await getAnthropic().messages.create(
      {
        model: REWRITE_MODEL,
        max_tokens: 300,
        thinking: { type: "disabled" },
        system: GENERAL_SYSTEM_PROMPT,
        messages: [{ role: "user", content: prompt }],
      },
      { timeout: 8000, maxRetries: 0 }
    );
    const block = response.content.find((b) => b.type === "text");
    const text = block?.type === "text" ? block.text.trim() : "";
    if (!text || /^REFER\b/i.test(text) || text.length > MAX_CHARS || text.includes("$")) return null;
    if (ungroundedReferences(text, []).length > 0) return null;
    return text;
  } catch {
    return null;
  }
}
