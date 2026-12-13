"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseSseStream } from "@/lib/chat/sse-client";
import { detectCrisis } from "@/lib/safety/crisis";
import type { UiMessage } from "./ChatMessage";

const STORAGE_KEY = "maryland-compass:conversation";
const MAX_LENGTH = 1000;
const SEARCHING = "Searching Maryland resources…";
const GENERIC_ERROR = "Sorry, something went wrong. Please try again.";
const RATE_LIMIT_ERROR = "You're asking quickly. Please wait a minute and try again.";
const DAILY_LIMIT_ERROR = "We've reached today's limit. If you need help right now, call 211, or 911 in an emergency.";
const TOO_LONG_ERROR = "That message couldn't be sent. Please shorten it and try again.";

interface StoredIds {
  conversationId: string;
  sessionToken: string;
}

function readIds(): StoredIds | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredIds>;
    if (typeof parsed.conversationId === "string" && typeof parsed.sessionToken === "string") {
      return { conversationId: parsed.conversationId, sessionToken: parsed.sessionToken };
    }
  } catch {
    // fall through: unreadable ids are treated like corrupt ones
  }
  writeIds(null);
  return null;
}

function writeIds(ids: StoredIds | null) {
  try {
    if (ids) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // storage unavailable (private mode): the conversation just won't survive a refresh
  }
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly retryAfterSeconds = 0
  ) {
    super(`HTTP ${status}`);
  }
}

// Urgent help must not depend on the network: detect on this device too (the server confirms).
function crisisKinds(text: string) {
  const kinds = detectCrisis(text);
  return kinds.length > 0 ? kinds : undefined;
}

function post(message: string, ids: StoredIds | null, signal: AbortSignal): Promise<Response> {
  return fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(ids ? { message, ...ids } : { message }),
    signal,
  });
}

export function useChat() {
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);
  const epochRef = useRef(0);
  const counterRef = useRef(0);
  const lastUserText = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Messages are not restored after a refresh, so a stored conversation would continue invisibly.
  useEffect(() => writeIds(null), []);
  useEffect(
    () => () => {
      epochRef.current += 1;
      abortRef.current?.abort();
    },
    []
  );

  const nextId = () => `m${++counterRef.current}`;

  const run = useCallback(async (text: string, assistantId: string) => {
    const epoch = epochRef.current;
    const alive = () => epochRef.current === epoch;
    const patch = (fn: (m: UiMessage) => UiMessage) =>
      setMessages((ms) => ms.map((m) => (m.id === assistantId ? fn(m) : m)));
    const controller = new AbortController();
    abortRef.current = controller;
    let finished = false;

    try {
      let res = await post(text, readIds(), controller.signal);
      if (res.status === 403 && readIds()) {
        writeIds(null);
        res = await post(text, null, controller.signal);
      }
      if (!res.ok || !res.body) throw new HttpError(res.status, Number(res.headers.get("retry-after")) || 0);

      for await (const e of parseSseStream(res.body)) {
        if (!alive()) return;
        if (e.event === "crisis") patch((m) => ({ ...m, crisis: e.data.kinds }));
        else if (e.event === "status") patch((m) => ({ ...m, status: e.data.message }));
        else if (e.event === "token") patch((m) => ({ ...m, text: m.text + e.data.text, status: undefined }));
        else if (e.event === "sources") patch((m) => ({ ...m, sources: e.data.sources, status: undefined }));
        else if (e.event === "done") {
          writeIds({ conversationId: e.data.conversationId, sessionToken: e.data.sessionToken });
          finished = true;
        } else throw new Error("stream error");
      }
      if (!finished) throw new Error("stream ended early");
      patch((m) => ({ ...m, status: undefined }));
    } catch (err) {
      if (!alive()) return;
      if (err instanceof HttpError && err.status === 400) writeIds(null);
      patch((m) => ({ ...m, status: undefined, failed: true }));
      setError(
        err instanceof HttpError && err.status === 400
          ? TOO_LONG_ERROR
          : err instanceof HttpError && err.status === 429
            ? err.retryAfterSeconds > 120
              ? DAILY_LIMIT_ERROR
              : RATE_LIMIT_ERROR
            : GENERIC_ERROR
      );
    } finally {
      if (alive()) {
        busyRef.current = false;
        setBusy(false);
      }
    }
  }, []);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || text.length > MAX_LENGTH || busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      setError(null);
      lastUserText.current = text;
      const assistantId = nextId();
      setMessages((ms) => [
        ...ms,
        { id: nextId(), role: "user", text, sources: [] },
        { id: assistantId, role: "assistant", text: "", sources: [], status: SEARCHING, crisis: crisisKinds(text) },
      ]);
      await run(text, assistantId);
    },
    [run]
  );

  const retry = useCallback(async () => {
    const text = lastUserText.current;
    if (!text || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    const assistantId = nextId();
    setMessages((ms) => {
      const kept = ms.at(-1)?.role === "assistant" ? ms.slice(0, -1) : ms;
      return [
        ...kept,
        { id: assistantId, role: "assistant", text: "", sources: [], status: SEARCHING, crisis: crisisKinds(text) },
      ];
    });
    await run(text, assistantId);
  }, [run]);

  const reset = useCallback(() => {
    epochRef.current += 1;
    abortRef.current?.abort();
    busyRef.current = false;
    lastUserText.current = null;
    writeIds(null);
    setMessages([]);
    setError(null);
    setBusy(false);
  }, []);

  return { messages, busy, error, send, retry, reset };
}
