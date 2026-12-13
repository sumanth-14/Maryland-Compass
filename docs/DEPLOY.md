# Deploying Maryland Compass

This app is prepared for deployment but has **not** been deployed. Follow this page when you are ready;
it should take about 20 minutes if your accounts already exist. Nothing here needs a secret written into
a file that is committed: only variable **names** appear in this document.

## Before you start

You need:

- **A GitHub account** (to hold the code) and **a Vercel account** (to run the app). Sign in to Vercel with GitHub.
- **The Supabase project** you already use. For a demo you can reuse it as is: it is already migrated and
  filled with the 16 state pages. For a real public launch, create a second, separate Supabase project for
  production (see "Deploy", step 3).
- **An Anthropic API key**, and a **monthly spend limit** set in the Anthropic console before the site is public.
- **A Voyage API key with billing turned on.** When this app was tested on Voyage's free tier it allowed only
  3 requests per minute, and every chat question needs one. Two people asking at the same time will hit that
  wall, which is the worst thing that could happen during a demo.
- **Node.js (a current LTS version)** and this repository on your computer, for running the database steps.

## Recommended setup

- **Vercel runs the app.** The pages and the chat and health endpoints are all part of one Next.js project
  (the endpoints are Next.js route handlers), so there is **no separate backend server to run**.
- **Supabase is the database** (conversations, saved pages, rate-limit counters). It stays where it is.
- **Anthropic and Voyage** are called from the server over the internet.
- **Ingestion and migrations run from your laptop**, never on Vercel. They need the direct database
  connection and can take minutes, which is not what Vercel's request functions are for.
- Only if you outgrow this: any host that can run Node.js works (`npm run build`, then `npm run start`),
  or a Docker container (the Next.js docs describe both). You do not need either to start.

## Environment variables

Set these in Vercel under Project, Settings, Environment Variables. Mark every secret as **Sensitive**.
Never give a secret a name starting with `NEXT_PUBLIC_`: those are sent to every visitor's browser.

| Name | What it is | Secret? | Set in Vercel? |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project address | No | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase's public key, safe for browsers by design | No | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Full-access database key, used only on the server | **Yes** | Yes |
| `SUPABASE_DB_URL` | Direct database connection, used by `db:migrate` and `ingest` | **Yes** | **No** (your laptop only) |
| `VOYAGE_API_KEY` | Turns text into numbers for search | **Yes** | Yes (also on your laptop for `ingest`) |
| `ANTHROPIC_API_KEY` | The AI that rewrites questions and writes answers | **Yes** | Yes |
| `LOG_PROMPTS` | Optional. `1` also logs the (personal-number-scrubbed) question text | No | **Leave unset** in production |

Your local `.env.local` file holds the same names and is ignored by git. Check that it never gets committed:
`git ls-files` should list no `.env` file.

## Deploy

1. **Put the code on GitHub.** Create an empty repository on github.com (private is fine). Then, in this folder:
   `git remote add origin <the repository address>` and `git push -u origin master`.
2. **Create the Vercel project.** In Vercel choose Add New, Project, import the repository. Vercel detects
   Next.js by itself. Before the first deploy, add the environment variables from the table above.
   Click Deploy.
3. **Choose the production database.**
   - *Demo:* keep using the current Supabase project. Nothing more to do.
   - *Separate production project:* create it in Supabase, copy its URL and keys into Vercel, then run the
     database steps from your laptop against it. Variables you set in the terminal take priority over
     `.env.local`. They must reach **both** commands, so set them first and then run the two commands.
     In PowerShell (the variables last for that terminal window, so close it afterwards):
     `$env:SUPABASE_DB_URL="<connection string>"; $env:VOYAGE_API_KEY="<key>"`, then
     `npm run db:migrate; if ($?) { npm run ingest }`.
     In a Unix shell: `(export SUPABASE_DB_URL=... VOYAGE_API_KEY=...; npm run db:migrate && npm run ingest)`.
     Do not put the variables in front of just the first command on one line: that form reaches only that command,
     and the second one would then use your development database.
     `db:migrate` is safe to run again at any time. `ingest` takes several minutes (it waits for Voyage).
4. **Redeploy after any change to environment variables**: Vercel applies them only to new deployments.

## Smoke test

After the first deploy, on the live address:

1. `/` shows the landing page with the "NOT A GOVERNMENT WEBSITE" strip.
2. `/api/health` shows `{"status":"ok","db":"connected"}`.
3. `/chat`: tap the SNAP example. An answer streams in with a source card; tap `[1]` and it jumps to the card.
4. Type `I have no food today`. The red-bordered help box with a **Call 211** button appears first.
5. Type `What is the weather in Paris?` It declines and points to 211.
6. On a real phone, open the address and add it to the home screen (Chrome: menu, Install app or Add to Home
   screen; Safari: Share, Add to Home Screen). It opens straight to the chat. This needs the secure (https) address Vercel gives you.

## Go-live checklist

- [ ] Voyage billing is on.
- [ ] A spend limit is set in the Anthropic console.
- [ ] All environment variables above are set in Vercel, secrets marked Sensitive, `LOG_PROMPTS` **not** set.
- [ ] `/api/health` reports ok on the live address.
- [ ] Ingestion has been run against the production database (the health check passes even with zero pages, so
      also ask a real question and confirm it cites a source).
- [ ] `curl -I <address>` shows `content-security-policy`, `x-frame-options` and `x-content-type-options`.
- [ ] Tested on a real phone, including the home-screen install.
- [ ] Someone other than you has asked it three questions and read the disclaimer.

## Monitoring

- In Vercel, open the project, then Logs. The chat writes **one JSON line per step**: `request`, `crisis`,
  `rewrite`, `retrieve`, `generate`, `done` (and `error`). Each `done` line has an `outcome`:
  `answered`, `referred` (nothing relevant found, pointed to 211), `lowConfidence` (answered without citing a
  source and added a note), `cancelled` (the visitor left mid-answer) or `error`.
- Question text is **not** in the logs unless `LOG_PROMPTS=1`. Do not turn that on for the public site.
- Limits in the code (`lib/rate-limit.ts`): 10 questions a minute and 100 a day per visitor, 2000 a day for
  everyone. When the overall limit is reached, every visitor sees "We've reached today's limit" until the
  next UTC midnight.

## Rollback

- Vercel keeps every earlier deployment. Open Deployments, pick a working one, and promote it back to
  production (check Vercel's current documentation for the exact button).
- Environment variable changes need a new deployment to take effect, including when rolling back.
- Redeploying does not undo database changes. All migrations here are written to be safe to run again;
  never edit one that has already been applied, add a new numbered file instead.

## If something breaks

- **"You're asking quickly"**: one visitor went over 10 questions a minute. Waiting a minute fixes it.
- **"We've reached today's limit"**: a visitor passed 100 questions a day, or everyone together passed 2000.
- **"We're busy right now" (503)**: the limiter or the database could not be reached. Check `/api/health` and Supabase.
- **A generic "something went wrong" in the chat**: find the `error` line in the Vercel logs for that time.
- **Answers slow or failing with 429 in the logs**: that is Voyage's free-tier limit; turn on billing.
- **An answer stops mid-sentence**: the chat endpoint asks for up to 60 seconds. Check Vercel's current duration limit for your plan.

## Costs and terms

- Every chat question makes **one** Voyage embedding call and **two** Anthropic calls (a quick one that rewrites
  the question and a larger one that writes the answer). This page deliberately gives no prices: look at each
  provider's current pricing page, and use the spend limits and the per-visitor and overall limits above.
- Check that your Vercel plan allows your kind of use (for example, whether it is meant for personal or
  non-commercial projects) and what its function time limits are.

## Keeping it current

State web pages change. Re-run `npm run ingest` now and then (it skips unchanged pages and removes pages no
longer in `scripts/ingest/seed-urls.json`).
