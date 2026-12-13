"use client";

import { useState, type KeyboardEvent, type Ref } from "react";

export function Composer({
  onSend,
  busy,
  inputRef,
}: {
  onSend: (text: string) => void;
  busy: boolean;
  inputRef?: Ref<HTMLTextAreaElement>;
}) {
  const [value, setValue] = useState("");

  const submit = () => {
    if (busy || !value.trim()) return;
    onSend(value);
    setValue("");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter while composing (IME) confirms a character; it must not send half-typed text.
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex items-end gap-2"
    >
      <label htmlFor="question" className="sr-only">
        Your question
      </label>
      <textarea
        id="question"
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        maxLength={1000}
        rows={1}
        placeholder="Type your question here…"
        className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none rounded-xl border-2 border-ink px-3 py-2"
      />
      <button
        type="submit"
        disabled={busy}
        className="min-h-11 rounded-lg bg-maryland-red px-5 font-bold text-white disabled:opacity-70"
      >
        {busy ? "Asking…" : "Ask"}
      </button>
    </form>
  );
}
