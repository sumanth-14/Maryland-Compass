import { config } from "dotenv";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "pg";
import { cleanHtml } from "./clean";
import { chunkContent } from "./chunk";
import { embedTexts } from "../../lib/embeddings";

config({ path: join(__dirname, "..", "..", ".env.local") });

const USER_AGENT = "maryland-compass-ingest/0.1";

export type IngestStatus = "inserted" | "updated" | "unchanged" | "failed";

export interface IngestEntry {
  url: string;
  title?: string;
}

export interface IngestResult {
  status: IngestStatus;
  url: string;
  detail?: string;
}

const FETCH_TIMEOUT_MS = 15000;

export async function defaultFetchHtml(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText} fetching ${url}`);
  }
  // Several seed URLs redirect to the same landing page as other seed URLs,
  // which (now that content_hash isn't globally unique) ingests silently as
  // duplicate content. Surfacing the redirect lets an operator curate the
  // seed list instead of the content being silently merged or duplicated.
  if (response.url !== url) {
    console.warn(`Redirected: ${url} -> ${response.url}`);
  }
  return response.text();
}

function toVectorLiteral(embedding: number[]): string {
  return `[${embedding.join(",")}]`;
}

export async function ingestOne(
  entry: IngestEntry,
  opts: { dbClient: Client; fetchHtml?: (url: string) => Promise<string> }
): Promise<IngestResult> {
  const fetchHtml = opts.fetchHtml ?? defaultFetchHtml;
  const { dbClient } = opts;

  try {
    const html = await fetchHtml(entry.url);
    const { title, contentHtml } = cleanHtml(html, entry.url);
    const chunks = chunkContent(contentHtml, entry.title ?? title);

    if (chunks.length === 0) {
      return { status: "failed", url: entry.url, detail: "no extractable content" };
    }

    const contentText = chunks.map((c) => c.text).join("\n");
    const contentHash = createHash("sha256").update(contentText).digest("hex");

    const existing = await dbClient.query<{ id: string; content_hash: string }>(
      "select id, content_hash from documents where url = $1",
      [entry.url]
    );

    if (existing.rowCount && existing.rows[0].content_hash === contentHash) {
      return { status: "unchanged", url: entry.url };
    }

    // Embed before touching the DB: if this throws (rate limit exhausted, a
    // non-429 API error), the document's row is left exactly as it was,
    // so a later re-run retries it instead of silently reporting "unchanged"
    // against a hash that has no matching chunks.
    const embeddings = await embedTexts(
      chunks.map((c) => c.text),
      "document"
    );

    await dbClient.query("BEGIN");
    try {
      const upserted = await dbClient.query<{ id: string }>(
        `insert into documents (url, title, content_hash)
         values ($1, $2, $3)
         on conflict (url) do update set title = excluded.title, content_hash = excluded.content_hash, updated_at = now()
         returning id`,
        [entry.url, entry.title ?? title, contentHash]
      );
      const documentId = upserted.rows[0].id;

      // ponytail: wholesale chunk replace on any content change, no diffing against the
      // previous version's chunks — fine at this seed-list scale (~20 pages), revisit if
      // re-embedding cost matters once the corpus grows.
      await dbClient.query("delete from chunks where document_id = $1", [documentId]);

      for (let i = 0; i < chunks.length; i++) {
        await dbClient.query(
          `insert into chunks (document_id, chunk_index, heading, text, embedding)
           values ($1, $2, $3, $4, $5::vector)`,
          [documentId, i, chunks[i].heading, chunks[i].text, toVectorLiteral(embeddings[i])]
        );
      }

      await dbClient.query("COMMIT");
      return { status: existing.rowCount ? "updated" : "inserted", url: entry.url };
    } catch (err) {
      await dbClient.query("ROLLBACK");
      throw err;
    }
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return { status: "failed", url: entry.url, detail };
  }
}

export async function pruneDocuments(dbClient: Client, keepUrls: string[]): Promise<number> {
  if (keepUrls.length === 0) return 0;
  const result = await dbClient.query("delete from documents where url <> all($1::text[])", [keepUrls]);
  return result.rowCount ?? 0;
}

async function main() {
  const dbUrl = process.env.SUPABASE_DB_URL;
  if (!dbUrl) {
    console.error("SUPABASE_DB_URL is not set");
    process.exit(1);
  }

  const seedPath = join(__dirname, "seed-urls.json");
  const entries: IngestEntry[] = JSON.parse(readFileSync(seedPath, "utf-8"));

  const dbClient = new Client({ connectionString: dbUrl });
  await dbClient.connect();

  const results: IngestResult[] = [];
  for (const entry of entries) {
    const result = await ingestOne(entry, { dbClient });
    results.push(result);
    console.log(`${result.status.padEnd(9)} ${result.url}${result.detail ? ` — ${result.detail}` : ""}`);
  }

  const pruned = await pruneDocuments(dbClient, entries.map((e) => e.url));
  console.log(`pruned ${pruned} documents not in the seed list`);

  await dbClient.end();

  const counts = results.reduce<Record<string, number>>((acc, r) => {
    acc[r.status] = (acc[r.status] ?? 0) + 1;
    return acc;
  }, {});
  console.log(
    `\nDone: ${results.length} URLs — ${JSON.stringify(counts)}`
  );

  if (results.length > 0 && results.every((r) => r.status === "failed")) {
    console.error("Every URL failed — likely a systemic problem (DB connection, API key).");
    process.exit(1);
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
