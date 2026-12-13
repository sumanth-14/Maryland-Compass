"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ChatMessage } from "./ChatMessage";
import { Composer } from "./Composer";
import { EmergencyBar } from "./EmergencyBar";
import { ExampleQuestions } from "./ExampleQuestions";
import { CHAT_CAUTION, SHORT_NOTICE } from "@/components/landing/copy";
import { CRISIS_COPY, CRISIS_ORDER } from "@/lib/safety/crisis";
import { useChat } from "./useChat";

export function ChatScreen() {
  const { messages, busy, error, send, retry, reset } = useChat();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  // Bring the new question to the top once per send; the answer then streams in
  // below it without the page jumping under the reader on every token.
  useEffect(() => {
    const questions = logRef.current?.querySelectorAll("[data-user-message]");
    questions?.[questions.length - 1]?.scrollIntoView?.({ block: "start" });
  }, [messages.length]);

  // Only refocus where there is no on-screen keyboard to pop up.
  const focusInput = () => {
    if (window.matchMedia?.("(pointer: fine)").matches) inputRef.current?.focus();
  };

  const ask = (text: string) => {
    void send(text);
    focusInput();
  };

  const last = messages.at(-1);
  const crisisKind = CRISIS_ORDER.find((k) => last?.crisis?.includes(k));
  const body =
    error ??
    (busy
      ? (last?.status ?? "Writing the answer…")
      : last?.role === "assistant" && last.text && !last.failed
        ? last.text.replace(/\*\*/g, "").replace(/^\s*[-*•]\s+/gm, "")
        : "");
  // Urgent help is announced before anything else.
  const announcement = [crisisKind ? CRISIS_COPY[crisisKind].headline : "", body].filter(Boolean).join(" ");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b-4 border-maryland-red bg-maryland-gold">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="text-xl font-extrabold sm:text-2xl">Maryland Compass</h1>
            <p className="text-base font-semibold">Unofficial helper</p>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                reset();
                focusInput();
              }}
              className="min-h-11 whitespace-nowrap rounded-lg border-2 border-ink px-4 font-bold"
            >
              Start over
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-4">
        {messages.length === 0 && (
          <>
            <p className="text-neutral-700">Ask about Maryland state services in plain words.</p>
            <p className="mt-2 text-neutral-700">{CHAT_CAUTION}</p>
            <p className="mt-2 text-neutral-700">
              {SHORT_NOTICE}{" "}
              <Link href="/" className="-my-3 inline-block py-3 font-bold text-maryland-red underline">
                About this site
              </Link>
            </p>
            <ExampleQuestions onPick={ask} />
          </>
        )}
        <div ref={logRef} role="log" aria-live="off" className="space-y-4">
          {messages.map((m) => (
            <ChatMessage key={m.id} message={m} idPrefix={m.id} />
          ))}
        </div>
        <div data-testid="announcer" aria-live="polite" aria-atomic="true" className="sr-only">
          {announcement}
        </div>
        {error && (
          <div role="alert" className="mt-4 rounded-xl border-2 border-maryland-red bg-white p-4">
            <p className="font-semibold">{error}</p>
            <button
              type="button"
              onClick={() => {
                void retry();
                focusInput();
              }}
              className="mt-2 min-h-11 rounded-lg bg-maryland-red px-5 font-bold text-white"
            >
              Try again
            </button>
          </div>
        )}
      </main>

      <div className="sticky bottom-0 border-t-2 border-ink bg-white">
        <div className="mx-auto w-full max-w-3xl px-4 pt-3">
          <Composer onSend={ask} busy={busy} inputRef={inputRef} />
        </div>
        <div className="mt-3">
          <EmergencyBar />
        </div>
      </div>
    </div>
  );
}
