import "server-only";
import { loadHistory, saveMessage, saveSources, startConversation } from "@/lib/chat/persist";
import { logEvent, newRequestId, startTimer } from "@/lib/log";
import { ANSWER_MODEL } from "@/lib/rag/llm";
import {
  buildSources,
  NOT_IN_PAGES,
  citedSources,
  REFERRAL_MESSAGE,
  streamAnswer,
  UNGROUNDED_NOTE,
  ZERO_SOURCE_NOTE,
} from "@/lib/rag/generate";
import { ungroundedReferences } from "@/lib/rag/grounding";
import { answerFromGeneralKnowledge, GENERAL_NOTE } from "@/lib/rag/general";
import { rewriteQuery } from "@/lib/rag/query-rewrite";
import { retrieveChunks } from "@/lib/rag/retrieve";
import { detectCrisis } from "@/lib/safety/crisis";
import { scrubPii } from "@/lib/safety/pii";
import type { ChatRequest, RetrievedChunk, SseEvent } from "@/lib/types";

const GENERIC_ERROR = "Sorry, something went wrong on our end. Please try again in a moment.";

type Outcome = "answered" | "general" | "referred" | "lowConfidence" | "error" | "cancelled";

function bestChunkIdByUrl(chunks: RetrievedChunk[]): Map<string, string> {
  const best = new Map<string, RetrievedChunk>();
  for (const c of chunks) {
    const current = best.get(c.url);
    if (!current || c.similarity > current.similarity) best.set(c.url, c);
  }
  return new Map([...best].map(([url, c]) => [url, c.chunkId]));
}

export async function* runChat(req: ChatRequest): AsyncGenerator<SseEvent> {
  const requestId = newRequestId();
  const totalMs = startTimer();
  let outcome: Outcome = "error";
  let failed = false;
  let finished = false;

  try {
    // Everything downstream (database, embeddings, models, logs) only sees the scrubbed text.
    const { text: message, redactions } = scrubPii(req.message);
    logEvent("request", {
      requestId,
      messageLength: message.length,
      redactions,
      hasConversation: Boolean(req.conversationId),
      message,
    });

    // Crisis help comes first and does not depend on anything below succeeding.
    const kinds = detectCrisis(message);
    if (kinds.length > 0) {
      logEvent("crisis", { requestId, kinds });
      yield { event: "crisis", data: { kinds } };
    }

    const { conversationId, sessionToken } =
      req.conversationId && req.sessionToken
        ? { conversationId: req.conversationId, sessionToken: req.sessionToken }
        : await startConversation();

    const history = await loadHistory(conversationId);
    await saveMessage(conversationId, "user", message);

    yield { event: "status", data: { message: "Searching Maryland resources…" } };

    let elapsed = startTimer();
    const query = await rewriteQuery(message, history);
    logEvent("rewrite", { requestId, ms: elapsed(), changed: query !== message, query });

    elapsed = startTimer();
    const chunks = await retrieveChunks(query);
    logEvent("retrieve", {
      requestId,
      ms: elapsed(),
      kept: chunks.length,
      chunkIds: chunks.map((c) => c.chunkId),
      similarities: chunks.map((c) => Number(c.similarity.toFixed(3))),
    });

    let answer = "";
    elapsed = startTimer();
    let fallback = chunks.length === 0;
    if (!fallback) {
      // Hold back the first few characters only while they could still be the "pages don't help" marker.
      let held = "";
      let decided = false;
      for await (const text of streamAnswer(message, chunks, history)) {
        if (decided) {
          answer += text;
          yield { event: "token", data: { text } };
          continue;
        }
        held += text;
        if (held.trim() === NOT_IN_PAGES) {
          fallback = true;
          break;
        }
        if (!NOT_IN_PAGES.startsWith(held.trimStart())) {
          decided = true;
          answer = held;
          yield { event: "token", data: { text: held } };
        }
      }
      if (!fallback && !decided && held) {
        answer = held;
        yield { event: "token", data: { text: held } };
      }
      outcome = "answered";
    }
    if (fallback) {
      // No official page helps: a stable Maryland fact may be answered, clearly labeled; anything else is referred.
      const general = await answerFromGeneralKnowledge(message, history);
      logEvent("general", { requestId, ms: elapsed(), used: general !== null });
      answer = general ? `${GENERAL_NOTE}\n\n${general}` : REFERRAL_MESSAGE;
      yield { event: "token", data: { text: answer } };
      outcome = general ? "general" : "referred";
    }

    // Only the pages the finished answer actually cites are shown and stored as its sources.
    const cards = fallback ? [] : citedSources(answer, buildSources(chunks));
    const ungrounded = !fallback ? ungroundedReferences(answer, chunks) : [];
    if (chunks.length > 0) {
      logEvent("generate", { requestId, ms: elapsed(), model: ANSWER_MODEL, outputChars: answer.length, citedCount: cards.length, ungrounded: ungrounded.length });
    }

    if (!fallback && cards.length === 0) {
      const note = `\n\n${ZERO_SOURCE_NOTE}`;
      answer += note;
      yield { event: "token", data: { text: note } };
      outcome = "lowConfidence";
    }

    if (ungrounded.length > 0) {
      const note = `\n\n${UNGROUNDED_NOTE}`;
      answer += note;
      yield { event: "token", data: { text: note } };
      outcome = "lowConfidence";
    }

    yield { event: "sources", data: { sources: cards } };

    const messageId = await saveMessage(conversationId, "assistant", answer);
    const chunkIds = bestChunkIdByUrl(chunks);
    await saveSources(
      messageId,
      cards.map((card) => ({ ...card, chunkId: chunkIds.get(card.url)! }))
    );

    finished = true;
    yield { event: "done", data: { messageId, conversationId, sessionToken } };
  } catch (err) {
    failed = true;
    outcome = "error";
    logEvent("error", { requestId, error: err instanceof Error ? err.message : String(err) });
    yield { event: "error", data: { message: GENERIC_ERROR } };
  } finally {
    // Closed by the caller before the work finished (client went away): not an error.
    logEvent("done", {
      requestId,
      totalMs: totalMs(),
      outcome: failed ? "error" : finished ? outcome : "cancelled",
    });
  }
}
