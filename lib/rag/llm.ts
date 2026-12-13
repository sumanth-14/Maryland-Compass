import "server-only";
import Anthropic from "@anthropic-ai/sdk";

export const REWRITE_MODEL = "claude-haiku-5-5";
export const ANSWER_MODEL = "claude-sonnet-5-5";

let client: Anthropic | undefined;

export function getAnthropic(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("Missing required env var: ANTHROPIC_API_KEY");
  client ??= new Anthropic({ apiKey });
  return client;
}
