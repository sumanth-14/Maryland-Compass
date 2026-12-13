import { config } from "dotenv";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "pg";

config({ path: join(__dirname, "..", "..", ".env.local") });

export async function runMigrations(databaseUrl: string, migrationsDir: string): Promise<void> {
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    for (const file of files) {
      const sql = readFileSync(join(migrationsDir, file), "utf-8");
      try {
        await client.query(sql);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        throw new Error(`Migration failed in ${file}: ${message}`);
      }
    }
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  const dbUrl = process.env.SUPABASE_DB_URL;
  if (!dbUrl) {
    console.error("SUPABASE_DB_URL is not set");
    process.exit(1);
  }
  runMigrations(dbUrl, join(__dirname, "..", "..", "supabase", "migrations"))
    .then(() => console.log("Migrations applied successfully"))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
