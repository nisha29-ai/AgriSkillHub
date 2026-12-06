# AgriSkillHub Lite Plan

## Scope
Deliver a polished responsive MVP focused on the highest-value product loop: role-aware dashboard navigation, course discovery and enrollment, progress tracking, certificate verification, and farmer crop-analysis intake. Use local UI state for this lite pass; keep server/database wiring intact in the scaffold for the next phase.

## Design
Three directions considered: editorial field-notebook (0.06), dense enterprise ops (0.08), and **sunlit agritech workspace** (0.86). Chosen direction: a calm, premium agritech workspace with white surfaces, forest green navigation, mint-tinted highlights, and subtle grain/earth accents.

- **Design movement:** modern agritech editorial dashboard.
- **Core principles:** calm clarity, visible progress, grounded trust, fast scanning.
- **Color philosophy:** forest green signals growth and confidence; mint is used for momentum and positive states; warm sand creates an earthy human touch without making the interface rustic.
- **Layout paradigm:** left rail + asymmetric content canvas, with a strong hero greeting and stacked utility panels rather than a uniform card grid.
- **Signature elements:** seed-mark wordmark, thin progress tracks, small uppercase section labels, and warm sand chips.
- **Interaction philosophy:** every primary action should cause a visible state change, toast, or panel transition.
- **Animation:** restrained fades and 150–220ms hover lift only; no decorative motion loops.
- **Typography:** Inter/system sans for clarity, with generous display sizing and compact uppercase metadata.
- **Brand essence:** practical agriculture skills for the people growing tomorrow; grounded, optimistic, connected.
- **Brand voice:** direct and encouraging. Example: “Your next field skill is waiting.” / “AI guidance is a starting point, not a substitute for local expertise.”
- **Wordmark:** a simple sprout/seed glyph paired with a compact wordmark.
- **Signature brand color:** #1f6b4f forest green.

## Structure
- `client/src/pages/Home.tsx`: main dashboard shell and lite interactions.
- `client/src/App.tsx`: routes and providers.
- `client/src/index.css`: visual system and responsive styling.
- `drizzle/schema.ts`, `server/db.ts`, `server/routers.ts`: existing persistence/auth foundation for follow-on modules.

## Phase 2 architecture

Supabase is the requested application provider. `supabase/migrations/001_agri_skillhub.sql` owns PostgreSQL tables, indexes, triggers, and RLS. `server/_core/supabase.ts` keeps the service-role client server-only and validates bearer sessions. `server/phase2-router.ts` exposes role-guarded procedures for courses, enrollments, assignments, internships, certificates, crop analyses, notifications, and activity. `server/gemini.ts` is a backend-only Gemini adapter. The browser receives only the Supabase URL and anon key through the existing public config endpoint. `scripts/apply-supabase-migrations.mjs` applies the migration after the user configures their own database URL.

The Phase 2 implementation is intentionally credential-free. The existing lite dashboard is preserved and is not declared production data-backed until its queries are connected and tested against the user's Supabase project with separate role accounts.
