export type Inline =
  | { type: "text"; text: string }
  | { type: "bold"; inline: Inline[] }
  | { type: "cite"; n: number };

export type AnswerBlock =
  | { type: "paragraph"; inline: Inline[] }
  | { type: "bullets" | "numbered"; items: Inline[][] };

const INLINE = /\*\*(.+?)\*\*|\[(\d+)\]/g;
const CITE_ONLY = /\[(\d+)\]/g;
const BULLET = /^\s*(?:[-*•])\s+(.*)$/;
const NUMBERED = /^\s*\d+\.\s+(.*)$/;

// Inside **bold**, only citations are recognised (no nested bold).
function parseCites(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of text.matchAll(CITE_ONLY)) {
    if (m.index > last) out.push({ type: "text", text: text.slice(last, m.index) });
    out.push({ type: "cite", n: Number(m[1]) });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ type: "text", text: text.slice(last) });
  return out;
}

function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push({ type: "text", text: text.slice(last, m.index) });
    out.push(m[1] !== undefined ? { type: "bold", inline: parseCites(m[1]) } : { type: "cite", n: Number(m[2]) });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ type: "text", text: text.slice(last) });
  return out;
}

export function parseAnswer(text: string): AnswerBlock[] {
  const blocks: AnswerBlock[] = [];
  let paragraph: string[] = [];
  let list: { type: "bullets" | "numbered"; items: Inline[][] } | null = null;

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: "paragraph", inline: parseInline(paragraph.join(" ")) });
    paragraph = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };

  for (const line of text.split("\n")) {
    const bullet = BULLET.exec(line);
    const numbered = NUMBERED.exec(line);
    const item = bullet ?? numbered;
    if (item) {
      flushParagraph();
      const type = bullet ? "bullets" : "numbered";
      if (list && list.type !== type) flushList();
      list ??= { type, items: [] };
      list.items.push(parseInline(item[1]));
    } else if (line.trim() === "") {
      flushParagraph();
      flushList();
    } else {
      flushList();
      paragraph.push(line.trim());
    }
  }
  flushParagraph();
  flushList();
  return blocks;
}
