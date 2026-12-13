const VOYAGE_EMBEDDINGS_URL = "https://api.voyageai.com/v1/embeddings";
const MODEL = "voyage-3.5-lite";
const OUTPUT_DIMENSION = 512;
// Voyage's free tier resets its 3-requests/minute cap on a rolling 60s
// window; 6 retries (1+2+4+8+16+32 = 63s worst case) reliably outlasts it.
const MAX_RETRIES = 6;
const BASE_DELAY_MS = 1000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function embedTexts(
  texts: string[],
  inputType: "document" | "query",
  opts?: { maxRetries?: number; maxDelayMs?: number }
): Promise<number[][]> {
  const maxRetries = opts?.maxRetries ?? MAX_RETRIES;
  const maxDelayMs = opts?.maxDelayMs ?? 60000;
  const apiKey = process.env.VOYAGE_API_KEY;
  if (!apiKey) throw new Error("Missing required env var: VOYAGE_API_KEY");

  for (let attempt = 0; ; attempt++) {
    const response = await fetch(VOYAGE_EMBEDDINGS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input: texts,
        model: MODEL,
        input_type: inputType,
        output_dimension: OUTPUT_DIMENSION,
      }),
    });

    if (response.ok) {
      const json = (await response.json()) as {
        data: Array<{ embedding: number[]; index: number }>;
      };
      return json.data
        .sort((a, b) => a.index - b.index)
        .map((d) => d.embedding);
    }

    // Voyage's free tier caps unpaid accounts at 3 requests/minute; a batch
    // ingestion run or a test suite making several calls in a row routinely
    // trips it, and the limit clears itself shortly after.
    if (response.status === 429 && attempt < maxRetries) {
      const retryAfterHeader = response.headers.get("retry-after");
      const retryAfterSeconds = retryAfterHeader === null ? NaN : Number(retryAfterHeader);
      const delayMs = Math.min(
        Number.isFinite(retryAfterSeconds) && retryAfterSeconds >= 0
          ? retryAfterSeconds * 1000
          : BASE_DELAY_MS * 2 ** attempt,
        maxDelayMs
      );
      await sleep(delayMs);
      continue;
    }

    const body = await response.text();
    throw new Error(`Voyage embeddings request failed: ${response.status} ${response.statusText} — ${body}`);
  }
}
