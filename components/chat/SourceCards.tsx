import type { SourceCard } from "@/lib/types";

function safeHref(url: string): string | null {
  try {
    const { protocol } = new URL(url);
    return protocol === "https:" || protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

function hostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function SourceCards({ sources, idPrefix }: { sources: SourceCard[]; idPrefix: string }) {
  if (sources.length === 0) return null;
  return (
    <section className="mt-4" aria-label="Sources">
      <h3 className="text-base font-bold uppercase tracking-wide text-neutral-700">Where this came from</h3>
      <ol className="mt-2 space-y-2">
        {sources.map((s) => (
          <li
            key={s.url}
            id={`source-${idPrefix}-${s.n}`}
            className="scroll-mt-4 rounded-lg border-2 border-l-8 border-ink border-l-maryland-gold p-3"
          >
            {safeHref(s.url) ? (
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block min-h-11 [overflow-wrap:anywhere] font-bold text-maryland-red underline"
              >
                [{s.n}] {s.title}
              </a>
            ) : (
              <span className="block min-h-11 [overflow-wrap:anywhere] font-bold">
                [{s.n}] {s.title}
              </span>
            )}
            <div className="break-all text-base text-neutral-700">{hostname(s.url)}</div>
            <p className="mt-1 break-words text-neutral-800">{s.snippet}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
