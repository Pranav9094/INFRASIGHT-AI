# INFRA-SIGHT

**Know what to repair first.**

INFRA-SIGHT is being redesigned for campus, township, and industrial-estate maintenance teams. V1 focuses on roads and drainage. This branch currently provides a responsive sample workspace, Supabase schema/RLS foundations, and a FastAPI authentication/session foundation.

## Current status

- The dashboard and seeded asset examples are **sample data**, not live or customer records.
- Risk scores in the interface are rule-based examples; no trained AI model is connected.
- The sample workspace demonstrates issue reporting, recommendation decisions, and the complete work-order sequence through after-photo submission and engineer verification.
- Workflow changes and selected photos currently exist only in browser memory. They are not uploaded or persisted, and signed-in accounts still see sample records.
- Reports, PDF exports and CSV imports currently use sample records in browser memory. The public pilot form saves only when Supabase and its server-side rate-limit secret are configured.
- Live user administration and a shared pilot-enquiry inbox are not connected to the sample workspace.
- Privacy and Terms content is draft material and must be reviewed before a pilot.
- The previous live URL is not a configured deployment of this redesigned branch.

## Run the frontend

Requirements: Node.js compatible with the Vite version in `package-lock.json`.

```powershell
npm install
npm run dev
```

Without Supabase environment variables, the app opens in sample mode. The role selector is only a sample preview and is not authentication.

## Run the API locally

Requirements: Python 3.11 or later.

```powershell
python -m pip install -r requirements-dev.txt
python -m uvicorn backend.app:app --reload --port 8000 --env-file .env
```

The API health check is `http://127.0.0.1:8000/api/health`. Authenticated endpoints require a valid Supabase access token and an active `users_profile` row.

## Supabase setup

1. Create a Supabase project with PostGIS available.
2. Apply [`supabase/migrations/202612170001_init.sql`](./supabase/migrations/202612170001_init.sql), [`supabase/migrations/202612170002_workflow_functions.sql`](./supabase/migrations/202612170002_workflow_functions.sql), and [`supabase/migrations/202612170003_pilot_request_rate_limit.sql`](./supabase/migrations/202612170003_pilot_request_rate_limit.sql) in order using the Supabase SQL Editor.
3. Use [`supabase/seed.sql`](./supabase/seed.sql) only in a development project; it contains synthetic sample assets.
4. Create an organization and provision the first Auth user/profile using a trusted administrator process. The initial Admin profile cannot be self-created through the client.
5. Add the values from [`.env.example`](./.env.example) to a local `.env` file. Do not commit `.env` or use a Supabase service-role key in the browser.

The browser uses only the Supabase anon key; database access is constrained by RLS. The FastAPI session endpoint also uses the anon key and the user's bearer token. No service-role key is required by this foundation.

The workflow migration adds role-checked recommendation decisions and work-order transitions. It restricts direct workflow-table writes and requires an organization-scoped after-photo attachment before proof submission and closure. The pilot-request migration adds database-backed rate limiting and removes direct anonymous inserts. These policies and functions have contract tests, but must be applied and tested against a configured Supabase project before operational use.

## Sample risk scoring

The sample risk engine uses the approved weights: condition 35%, open issues 20%, drainage exposure 20%, traffic importance 15%, and asset age plus repeat repairs 10% (split 6%/4%). Condition is inverted; each open issue or repeat repair adds 20 risk points (capped at 100), while age adds 2 points per year (capped at 50 years). Drainage exposure and traffic importance are normalized to 0–100. Missing inputs contribute a neutral 50 and reduce confidence; confidence also decreases as observations get older. Sample map coordinates and history are synthetic and are not live asset locations.

## Vercel environment

Configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `ALLOWED_ORIGINS`, and a strong random `PILOT_RATE_LIMIT_SECRET` in Vercel's environment settings. Set `ALLOWED_ORIGINS` to the deployed app's origin. The `VITE_` values are browser-visible and must only contain the Supabase URL and anon key; never put the rate-limit secret or a service-role key in a `VITE_` variable. The Vite build serves the frontend, and `/api/*` routes are rewritten to the FastAPI function.

## Before a pilot preview

This workspace has no configured Supabase or Vercel project, so there is no deployable preview URL yet. To create one:

1. Create a Supabase project with PostGIS and apply all three migrations above in order. Seed only a development project with the synthetic records in `supabase/seed.sql`.
2. Provision an organization and its first Admin profile through a trusted process. Configure Supabase Auth redirect URLs for the Vercel preview and production origins.
3. Import the `business-redesign` branch into Vercel and set the environment values above for the Preview and Production environments. Use separate, strong `PILOT_RATE_LIMIT_SECRET` values; keep the secret server-side.
4. Deploy a preview and verify `/api/health`, the pilot-request flow, password recovery, tenant isolation, and the workflow RPCs against that Supabase project before inviting pilot users.

The public pilot request is the only new operational flow wired to the API/database. Dashboard issues, recommendations, work orders, photos, reports, and CSV imports still use browser-session sample data; they are not ready for live operations. The workflow RPCs and RLS policies have contract tests but have not been applied to or verified against a live Supabase project. Privacy and Terms are drafts and need review.

## Checks

```powershell
npm run lint
npm test
npm run build
python -m pytest -q
```
