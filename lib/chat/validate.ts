import { z } from "zod";
import type { ChatRequest } from "@/lib/types";

const MAX_MESSAGE_LENGTH = 1000;

const schema = z
  .object({
    message: z
      .string({ error: "message must be a string" })
      .trim()
      .min(1, "message must not be empty")
      .max(MAX_MESSAGE_LENGTH, `message must be at most ${MAX_MESSAGE_LENGTH} characters`),
    conversationId: z.string().uuid("conversationId must be a UUID").optional(),
    sessionToken: z.string().min(1, "sessionToken must not be empty").max(100, "sessionToken is too long").optional(),
  })
  .refine((v) => (v.conversationId === undefined) === (v.sessionToken === undefined), {
    message: "conversationId and sessionToken must be provided together",
  });

export function validateChatRequest(
  body: unknown
): { ok: true; value: ChatRequest } | { ok: false; error: string } {
  const parsed = schema.safeParse(body);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid request" };
  return { ok: true, value: parsed.data };
}
