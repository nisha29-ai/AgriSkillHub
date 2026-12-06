# AgriSkillHub Lite TODO

- [x] Provide a responsive professional agriculture platform shell named AgriSkillHub with a clean white background, forest green, light green, and subtle earthy accents.
- [x] Provide role-aware dashboard switching for students, farmers, companies, colleges, trainers, and administrators.
- [x] Let students browse available agriculture courses, enroll in training programs, track skills and learning progress, and view verified certificate status.
- [x] Let farmers submit a crop image intake and receive clearly labeled AI-assisted guidance with a disclaimer that it is not verified agricultural advice.
- [x] Provide course cards, progress indicators, recommendations, and activity panels that respond to user actions.
- [x] Provide a public certificate verification interaction using a verification ID.
- [ ] Persist production users, enrollments, submissions, evaluations, and certificates through the managed database and role-based access control.
- [ ] Connect secure storage uploads, Gemini or managed LLM chat, and real crop-image analysis.
- [ ] Implement full separate dashboards for company, college, trainer, and administrator workflows.
- [ ] Configure production deployment and secure external API/database credentials.

## Phase 2 backend scaffold

- [x] Add Supabase browser/server configuration placeholders without storing credentials.
- [x] Add PostgreSQL relational migration, indexes, triggers, and RLS policies for profiles, courses, enrollments, assignments, submissions, internships, applications, certificates, crop analyses, notifications, activity events, and file uploads.
- [x] Add Supabase email/password signup, login, and password recovery page.
- [x] Add server-side role guards and tRPC procedures for course, assignment, internship, certificate, crop analysis, notification, and activity workflows.
- [x] Add private Supabase Storage upload policy and backend-only Gemini adapter.
- [x] Add local migration/setup scripts and document credential-free validation boundaries.
- [ ] Configure user-owned Supabase/Gemini credentials and execute live migrations.
- [ ] Replace the lite dashboard preview records with provider-backed queries and verify each role using separate accounts.
- [ ] Run live RLS, Storage, Gemini, password recovery, and notification acceptance flows before declaring Phase 2 complete.
