import { RULES } from "./crisis-rules";

export type CrisisKind = "self_harm" | "danger" | "medical" | "basic_needs";

export interface CrisisNumber {
  label: string;
  tel: "988" | "911" | "211";
}

export const CRISIS_COPY: Record<CrisisKind, { headline: string; body: string; numbers: CrisisNumber[] }> = {
  self_harm: {
    headline: "You are not alone. Help is available right now.",
    body: "Call or text 988 any time to reach the Suicide & Crisis Lifeline. If you are in immediate danger, call 911.",
    numbers: [
      { label: "Call or text 988", tel: "988" },
      { label: "Call 911", tel: "911" },
    ],
  },
  danger: {
    headline: "If you are in danger, call 911.",
    body: "211 can also connect you with local help for safety and shelter.",
    numbers: [
      { label: "Call 911", tel: "911" },
      { label: "Call 211", tel: "211" },
    ],
  },
  medical: {
    headline: "This sounds like an emergency. Call 911 now.",
    body: "Do not wait for an online answer.",
    numbers: [{ label: "Call 911", tel: "911" }],
  },
  basic_needs: {
    headline: "If you need food or a place to stay today, call 211.",
    body: "They can connect you with local help right away.",
    numbers: [{ label: "Call 211", tel: "211" }],
  },
};

export const CRISIS_ORDER: CrisisKind[] = ["self_harm", "medical", "danger", "basic_needs"];
const URGENCY = CRISIS_ORDER;

export function detectCrisis(text: string): CrisisKind[] {
  const normalized = text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  return URGENCY.filter((kind) => RULES[kind].some((rule) => rule.test(normalized)));
}

export function crisisNumbers(kinds: CrisisKind[]): CrisisNumber[] {
  const ordered = URGENCY.filter((k) => kinds.includes(k));
  const seen = new Set<string>();
  const out: CrisisNumber[] = [];
  for (const kind of ordered) {
    for (const n of CRISIS_COPY[kind].numbers) {
      if (!seen.has(n.tel)) {
        seen.add(n.tel);
        out.push(n);
      }
    }
  }
  return out;
}
