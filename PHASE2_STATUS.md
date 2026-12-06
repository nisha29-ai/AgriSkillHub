# Phase 2 status

## Implemented in the repository

The project now contains Supabase browser/server adapters, a Supabase bearer-session context, a PostgreSQL migration covering profiles, courses, enrollments, assignments, submissions, internships, applications, certificates, crop analyses, notifications, activity events, and file uploads, plus row-level security and a private `crop-images` Storage bucket policy. Server procedures cover profile updates, course publishing/enrollment/progress, assignment create/submit/evaluate, internship create/apply/review, public certificate verification and issuance, crop image upload/analysis, agriculture assistant questions, notifications, and activity records. An authentication page supports Supabase email/password signup, login, and password recovery without putting service credentials in the browser.

## Locally validated without external credentials

`pnpm check` passes. `pnpm test` passes with 8 tests. `pnpm build` passes. The migration runner fails closed with a clear `SUPABASE_DB_URL is required` message when not configured, by design.

## Not yet verified

Live Supabase signup, email confirmation, password recovery, PostgreSQL migration execution, RLS behavior across separate accounts, private Storage upload/download, Gemini crop analysis, Gemini assistant responses, and production notification delivery require your own Supabase and Gemini projects. The existing lite dashboard still contains its original preview data and local presentation interactions; it has not been declared as a Phase 2 data-backed dashboard until those provider-backed queries are connected and tested with real role accounts.
