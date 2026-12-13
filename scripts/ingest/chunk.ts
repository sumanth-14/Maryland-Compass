import * as cheerio from "cheerio";

const MAX_CHUNK_LENGTH = 1800;
const HEADING_SELECTOR = "h1, h2, h3";
const CONTENT_SELECTOR = `${HEADING_SELECTOR}, p, li, blockquote`;

function splitOversized(text: string): string[] {
  if (text.length <= MAX_CHUNK_LENGTH) return [text];

  const parts: string[] = [];
  let rest = text;
  while (rest.length > MAX_CHUNK_LENGTH) {
    let breakAt = rest.lastIndexOf(" ", MAX_CHUNK_LENGTH);
    if (breakAt <= 0) breakAt = MAX_CHUNK_LENGTH;
    parts.push(rest.slice(0, breakAt).trim());
    rest = rest.slice(breakAt).trim();
  }
  if (rest.length > 0) parts.push(rest);
  return parts;
}

export function chunkContent(
  contentHtml: string,
  fallbackTitle: string
): Array<{ heading: string; text: string }> {
  const $ = cheerio.load(contentHtml);
  const body = $("body");

  // Readability (and real page markup generally) nests content inside wrapper
  // divs/articles of unknown depth, so walking direct children misses
  // everything; .find() walks the whole subtree in document order instead.
  // Skip matches already covered by a matched ancestor (e.g. a <p> inside a
  // <li>) so their text isn't counted twice.
  const nodes = body
    .find(CONTENT_SELECTOR)
    .filter((_, el) => $(el).parents(CONTENT_SELECTOR).length === 0)
    .toArray();

  // No structured content elements at all (bare text with no tags) — the
  // whole body's text becomes a single chunk rather than being dropped.
  if (nodes.length === 0) {
    const text = body.text().replace(/\s+/g, " ").trim();
    return text.length > 0 ? splitOversized(text).map((t) => ({ heading: fallbackTitle, text: t })) : [];
  }

  const sections: Array<{ heading: string; text: string }> = [];
  let currentHeading = fallbackTitle;
  let buffer: string[] = [];

  const flush = () => {
    const text = buffer.join(" ").replace(/\s+/g, " ").trim();
    if (text.length > 0) sections.push({ heading: currentHeading, text });
    buffer = [];
  };

  for (const el of nodes) {
    const $el = $(el);
    if ($el.is(HEADING_SELECTOR)) {
      flush();
      currentHeading = $el.text().trim();
    } else {
      const text = $el.text().trim();
      if (text.length > 0) buffer.push(text);
    }
  }
  flush();

  return sections.flatMap((section) =>
    splitOversized(section.text).map((text) => ({ heading: section.heading, text }))
  );
}
