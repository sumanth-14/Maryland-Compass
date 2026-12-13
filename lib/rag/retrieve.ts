import "server-only";
import { embedTexts } from "@/lib/embeddings";
import { createServerClient } from "@/lib/supabase/server";
import type { RetrievedChunk } from "@/lib/types";

// Calibrated against the 16-page seed corpus. 0.55 first cut off two on-topic casual
// phrasings that scored 0.537 and 0.541; unrelated questions score about 0.40, so 0.50
// still sits well clear of them. Re-checked by the out-of-scope eval questions.
export const MIN_SIMILARITY = 0.5;
const DEFAULT_MATCH_COUNT = 6;
// Fetch extra candidates: rank fusion can fill the top slots with keyword-only hits
// that the similarity cut then removes, which would otherwise leave good ones out.
const MIN_CANDIDATES = 12;

interface MatchRow {
  chunk_id: string;
  document_id: string;
  title: string;
  url: string;
  heading: string | null;
  text: string;
  similarity: number;
  score: number;
}

export async function retrieveChunks(
  query: string,
  opts?: { matchCount?: number; minSimilarity?: number; maxRetries?: number; maxDelayMs?: number }
): Promise<RetrievedChunk[]> {
  const matchCount = opts?.matchCount ?? DEFAULT_MATCH_COUNT;
  const [embedding] = await embedTexts([query], "query", {
    maxRetries: opts?.maxRetries ?? 2,
    maxDelayMs: opts?.maxDelayMs ?? 10000,
  });

  const { data, error } = await createServerClient().rpc("match_chunks", {
    query_embedding: `[${embedding.join(",")}]`,
    query_text: query,
    match_count: Math.max(matchCount, MIN_CANDIDATES),
  });
  if (error) throw new Error(`match_chunks failed: ${error.message}`);

  const minSimilarity = opts?.minSimilarity ?? MIN_SIMILARITY;
  return (data as MatchRow[])
    .filter((row) => row.similarity >= minSimilarity)
    .slice(0, matchCount)
    .map((row) => ({
      chunkId: row.chunk_id,
      documentId: row.document_id,
      title: row.title,
      url: row.url,
      heading: row.heading,
      text: row.text,
      similarity: row.similarity,
      score: row.score,
    }));
}
