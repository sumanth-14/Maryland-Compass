import type { ReactNode } from "react";
import { parseAnswer, type Inline } from "@/lib/chat/format";

function renderInline(inline: Inline[], sourceNumbers: number[], idPrefix: string): ReactNode[] {
  return inline.map((part, i) => {
    if (part.type === "bold") return <strong key={i}>{renderInline(part.inline, sourceNumbers, idPrefix)}</strong>;
    if (part.type === "cite") {
      if (sourceNumbers.includes(part.n)) {
        return (
          <a key={i} href={`#source-${idPrefix}-${part.n}`} className="font-bold text-maryland-red underline">
            [{part.n}]
          </a>
        );
      }
      return `[${part.n}]`;
    }
    return part.text;
  });
}

export function FormattedAnswer({
  text,
  sourceNumbers,
  idPrefix,
}: {
  text: string;
  sourceNumbers: number[];
  idPrefix: string;
}) {
  return (
    <div className="space-y-3 break-words">
      {parseAnswer(text).map((block, i) => {
        if (block.type === "paragraph") return <p key={i}>{renderInline(block.inline, sourceNumbers, idPrefix)}</p>;
        const items = block.items.map((item, j) => <li key={j}>{renderInline(item, sourceNumbers, idPrefix)}</li>);
        return block.type === "bullets" ? (
          <ul key={i} className="list-disc space-y-1 pl-6">{items}</ul>
        ) : (
          <ol key={i} className="list-decimal space-y-1 pl-6">{items}</ol>
        );
      })}
    </div>
  );
}
