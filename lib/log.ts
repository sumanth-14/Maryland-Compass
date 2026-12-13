import { randomBytes } from "node:crypto";

const NEVER_LOGGED = new Set(["sessionToken", "conversationId"]);
const ONLY_WITH_LOG_PROMPTS = new Set(["message", "query", "prompt"]);

export function logEvent(stage: string, fields: Record<string, unknown>): void {
  const allowPrompts = process.env.LOG_PROMPTS === "1";
  const safe = Object.fromEntries(
    Object.entries(fields).filter(
      ([key]) => !NEVER_LOGGED.has(key) && (allowPrompts || !ONLY_WITH_LOG_PROMPTS.has(key))
    )
  );
  console.log(JSON.stringify({ ts: new Date().toISOString(), level: "info", stage, ...safe }));
}

export function startTimer(): () => number {
  const start = performance.now();
  return () => Math.round(performance.now() - start);
}

export function newRequestId(): string {
  return randomBytes(4).toString("hex");
}
