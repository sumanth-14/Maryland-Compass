import type { CrisisKind } from "@/lib/safety/crisis";
import type { SourceCard } from "@/lib/types";
import { CrisisCallout } from "./CrisisCallout";
import { FormattedAnswer } from "./FormattedAnswer";
import { SourceCards } from "./SourceCards";

export interface UiMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  sources: SourceCard[];
  status?: string;
  failed?: boolean;
  crisis?: CrisisKind[];
}

export function ChatMessage({ message, idPrefix }: { message: UiMessage; idPrefix: string }) {
  if (message.role === "user") {
    return (
      <div
        data-user-message
        className="ml-8 scroll-mt-4 whitespace-pre-wrap break-words rounded-xl bg-maryland-gold-pale px-4 py-3"
      >
        {message.text}
      </div>
    );
  }

  // Nothing streamed and nothing urgent to show: the error alert says it, so skip an empty bubble.
  if (message.failed && !message.text && !message.crisis?.length) return null;

  return (
    <div className="rounded-xl border-2 border-neutral-300 p-4">
      {message.crisis && message.crisis.length > 0 && <CrisisCallout kinds={message.crisis} />}
      {message.status && !message.text && (
        <div>
          <p className="font-semibold">{message.status}</p>
          <div data-skeleton className="mt-3 h-4 rounded bg-neutral-200 motion-safe:animate-pulse" />
        </div>
      )}
      {message.text && (
        <FormattedAnswer text={message.text} sourceNumbers={message.sources.map((s) => s.n)} idPrefix={idPrefix} />
      )}
      {message.failed && message.text && (
        <p className="mt-3 font-semibold text-maryland-red">This answer was cut off. Please try again.</p>
      )}
      <SourceCards sources={message.sources} idPrefix={idPrefix} />
    </div>
  );
}
