import { runChat } from "@/lib/chat/run-chat";
import { verifyConversation } from "@/lib/chat/persist";
import { validateChatRequest } from "@/lib/chat/validate";
import { checkGlobalLimit, checkRateLimit, getClientIp } from "@/lib/rate-limit";

// A streamed answer can take a while; do not let the platform cut it off mid-sentence.
export const maxDuration = 60;

function tooMany(retryAfterSeconds: number): Response {
  // A wait of hours means a daily cap: "wait a minute" would be wrong and unhelpful.
  const error =
    retryAfterSeconds > 120
      ? "We've reached today's limit. If you need help right now, call 211, or 911 in an emergency."
      : "You're asking quickly. Please wait a minute and try again.";
  return Response.json({ error }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } });
}

export async function POST(request: Request): Promise<Response> {
  // First thing, so abusive traffic costs as little as possible.
  let limit;
  try {
    limit = await checkRateLimit(getClientIp(request));
  } catch (err) {
    console.error("checkRateLimit failed:", err);
    return Response.json({ error: "We're busy right now. Please try again in a moment." }, { status: 503 });
  }
  if (!limit.allowed) return tooMany(limit.retryAfterSeconds);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const validated = validateChatRequest(body);
  if (!validated.ok) return Response.json({ error: validated.error }, { status: 400 });
  const chatRequest = validated.value;

  // Only well-formed requests count toward the global daily cost cap.
  try {
    const global = await checkGlobalLimit();
    if (!global.allowed) return tooMany(global.retryAfterSeconds);
  } catch (err) {
    console.error("checkGlobalLimit failed:", err);
    return Response.json({ error: "We're busy right now. Please try again in a moment." }, { status: 503 });
  }

  if (chatRequest.conversationId && chatRequest.sessionToken) {
    let ok: boolean;
    try {
      ok = await verifyConversation(chatRequest.conversationId, chatRequest.sessionToken);
    } catch (err) {
      console.error("verifyConversation failed:", err);
      return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
    if (!ok) return Response.json({ error: "Conversation not found" }, { status: 403 });
  }

  const encoder = new TextEncoder();
  const events = runChat(chatRequest)[Symbol.asyncIterator]();
  // Pull one event at a time so a closed connection stops the generator (and its API calls).
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { value, done } = await events.next();
      if (done) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(`event: ${value.event}\ndata: ${JSON.stringify(value.data)}\n\n`));
    },
    async cancel() {
      await events.return?.(undefined);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
