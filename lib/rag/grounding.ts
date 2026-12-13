import type { RetrievedChunk } from "@/lib/types";

const DOMAIN = /\b(?:[a-z0-9-]+\.)+(?:gov|com|org|net|edu|us|io|info)\b/gi;
const PHONE = /(?<!\d)(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/g;

const digitsOf = (s: string) => s.replace(/\D/g, "");
const stripWww = (s: string) => s.toLowerCase().replace(/www\./g, "");

/**
 * Web addresses and phone numbers in `answer` that do not appear in the retrieved pages
 * (maryland.gov itself is always allowed), in order of first appearance. A person may act
 * on these, so an invented one must never pass as coming from the official pages.
 */
export function ungroundedReferences(answer: string, chunks: RetrievedChunk[]): string[] {
  const pages = chunks.map((c) => `${c.title} ${c.url} ${c.text}`);
  const haystack = stripWww(pages.join("\n"));
  const phoneDigits = pages.map(digitsOf);

  const found: Array<{ at: number; ref: string }> = [];
  for (const m of answer.matchAll(DOMAIN)) {
    const domain = stripWww(m[0]);
    if (domain !== "maryland.gov" && !haystack.includes(domain)) found.push({ at: m.index, ref: domain });
  }
  for (const m of answer.matchAll(PHONE)) {
    const digits = digitsOf(m[0]).replace(/^1(?=\d{10}$)/, "");
    if (!phoneDigits.some((d) => d.includes(digits))) found.push({ at: m.index, ref: m[0] });
  }
  return [...new Set(found.sort((a, b) => a.at - b.at).map((f) => f.ref))];
}
