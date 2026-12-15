# Maryland Compass

A plain-language helper for Maryland state services. Residents describe a problem in everyday words and get a
short, sourced answer with links to the official page it came from. It is an **independent, unofficial** project:
not run, funded or approved by the State of Maryland or any agency.

It answers only from official Maryland web pages it has read (retrieval-augmented generation), always with
citations, and says so when it does not know. For a simple, stable Maryland fact with no matching page (for example the state capital) it may answer from general knowledge, clearly labeled as not from an official page, and never for services, fees, dates or contacts. A crisis help box (988 / 911 / 211) appears first for urgent messages.

**Stack:** Next.js (App Router), Supabase Postgres + pgvector, Voyage embeddings, Anthropic Claude.

## Setup

1. Install dependencies: `npm install`
2. Create a free [Supabase](https://supabase.com) project (pgvector is available by default).
3. Create a `.env.local` file (never commit it) with these variables:

   | Variable | Where to get it |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Supabase **Settings → API** |
   | `SUPABASE_DB_URL` | Supabase **Settings → Database → Connection string** (local use only: migrations and ingestion) |
   | `VOYAGE_API_KEY` | [voyageai.com](https://www.voyageai.com) |
   | `ANTHROPIC_API_KEY` | [console.anthropic.com](https://console.anthropic.com) |

4. Create the database tables: `npm run db:migrate`
5. Read the official pages into the database: `npm run ingest` (slow on Voyage's free tier, 3 requests a minute)
6. Run it: `npm run dev`, then check `http://localhost:3000/api/health`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | Lint |
| `npm run db:migrate` | Apply `supabase/migrations/` (safe to re-run) |
| `npm run ingest` | Fetch the pages in `scripts/ingest/seed-urls.json`, embed and store them |

## Deploying

See [docs/DEPLOY.md](docs/DEPLOY.md) for Vercel, the environment variables (which are secret, which belong
where) and a go-live checklist. Set a spend limit on the Anthropic and Voyage accounts before going public.
