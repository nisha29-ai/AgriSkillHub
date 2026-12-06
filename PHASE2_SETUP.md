# AgriSkillHub Phase 2 setup

Phase 2 is implemented as a provider-backed integration layer without embedding credentials. The current repository keeps the existing visual design and adds Supabase/Gemini adapters, a PostgreSQL migration, RLS policies, role checks, storage rules, and setup scripts.

## Configure locally

1. Copy `.env.example` to `.env.local`.
2. Create a Supabase project and add its URL, anon key, service-role key, and PostgreSQL pooler connection to `.env.local`.
3. Create a Gemini API key and set `GEMINI_API_KEY`. Keep it backend-only; do not prefix it with `VITE_` and do not place it in any client module.
4. Keep `SUPABASE_STORAGE_BUCKET=crop-images` unless you intentionally change the migration and storage policy.
5. Configure Supabase Auth email/password and set the password-reset redirect URL to `APP_PUBLIC_URL/auth/reset`.
6. Apply the schema with `pnpm supabase:migrate`.
7. Start the app with `pnpm dev`.

## Scripts

`pnpm supabase:migrate` applies `supabase/migrations/001_agri_skillhub.sql` once and records it in `public._agri_skillhub_migrations`. The script requires `SUPABASE_DB_URL`; it never prints the connection string.

`pnpm check` validates TypeScript. `pnpm build` validates the browser and server production bundles. `pnpm test` runs the repository tests.

## Security notes

The browser receives only `SUPABASE_URL` and `SUPABASE_ANON_KEY` through the existing public config endpoint. `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL`, and `GEMINI_API_KEY` are server-only. RLS is enabled for every application table and the crop-images storage bucket is private by default.

## What cannot be verified without your credentials

The repository can validate types, builds, SQL file presence, and server-side guards without credentials. Live signup, email confirmation, password recovery, role separation, RLS enforcement, migrations against PostgreSQL, private Storage upload/download, and Gemini responses remain unverified until you run the setup steps with your own Supabase and Gemini projects. Do not treat those flows as complete until tested with separate accounts for at least a student, farmer, company, trainer, and administrator.

The current dashboard visual remains the Phase 1 lite preview. The Phase 2 server procedures and authentication page are present, but the dashboard's original preview records are intentionally not counted as persisted production data. The dashboard should be switched to provider-backed queries after credentials are configured and role-account tests pass.
