# INFRA-SIGHT

**Know what to repair first.**

INFRA-SIGHT is being redesigned for campus, township, and industrial-estate maintenance teams. V1 focuses on roads and drainage. This branch currently provides a responsive sample workspace, Supabase schema/RLS foundations, and a FastAPI authentication/session foundation.

## Current status

- The dashboard and seeded asset examples are **sample data**, not live or customer records.
- Risk scores in the interface are rule-based examples; no trained AI model is connected.
- Map, issue, recommendation, work-order, reporting, and administration workflows are still being built.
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
python -m uvicorn api.app:app --reload --port 8000
```

The API health check is `http://127.0.0.1:8000/api/health`. Authenticated endpoints require a valid Supabase access token and an active `users_profile` row.

## Supabase setup

1. Create a Supabase project with PostGIS available.
2. Apply [`supabase/migrations/202612170001_init.sql`](./supabase/migrations/202612170001_init.sql) using the Supabase SQL Editor.
3. Use [`supabase/seed.sql`](./supabase/seed.sql) only in a development project; it contains synthetic sample assets.
4. Create an organization and provision the first Auth user/profile using a trusted administrator process. The initial Admin profile cannot be self-created through the client.
5. Add the values from [`.env.example`](./.env.example) to a local `.env` file. Do not commit `.env` or use a Supabase service-role key in the browser.

The browser uses only the Supabase anon key; database access is constrained by RLS. The FastAPI session endpoint also uses the anon key and the user's bearer token. No service-role key is required by this foundation.

## Vercel environment

Configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `ALLOWED_ORIGINS` in Vercel's environment settings. The Vite build serves the frontend, and `/api/*` routes are rewritten to the FastAPI function. A live preview requires a configured Supabase project and Vercel project; neither is configured in this workspace.

## Checks

```powershell
npm run lint
npm test
npm run build
python -m pytest -q
```
