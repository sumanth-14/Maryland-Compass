import type { SseEvent } from "@/lib/types";

const KNOWN = new Set(["crisis", "status", "token", "sources", "done", "error"]);

function parseBlock(block: string): SseEvent | null {
  let name = "";
  const data: string[] = [];
  for (const line of block.split("\n")) {
    if (line.startsWith("event:")) name = line.slice(6).trim();
    else if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
  }
  if (!KNOWN.has(name)) return null;
  try {
    return { event: name, data: JSON.parse(data.join("\n")) } as SseEvent;
  } catch {
    throw new Error("Malformed event");
  }
}

export async function* parseSseStream(body: ReadableStream<Uint8Array>): AsyncGenerator<SseEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let end: number;
      while ((end = buffer.indexOf("\n\n")) !== -1) {
        const event = parseBlock(buffer.slice(0, end));
        buffer = buffer.slice(end + 2);
        if (event) yield event;
      }
    }
    buffer += decoder.decode();
    const last = buffer.trim() ? parseBlock(buffer) : null;
    if (last) yield last;
  } finally {
    // If the consumer stopped early, tell the network layer to stop downloading.
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
