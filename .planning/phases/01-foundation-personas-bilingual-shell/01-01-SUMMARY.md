# Phase 1 Summary — MoES / IMD Foundation, Real Auth & Bilingual Shell

**Completed:** 2026-12-16
**Plan:** [01-01-PLAN.md](file:///d:/VidyaSathi/.planning/phases/01-foundation-personas-bilingual-shell/01-01-PLAN.md)

## Implemented

1. **Complete Upfront SQLite / Prisma Schema ([prisma/schema.prisma](file:///d:/VidyaSathi/prisma/schema.prisma))**
   - Models: `User` (`TRAINEE`, `TRAINER`, `ADMIN`; `PENDING`, `APPROVED`, `REJECTED`), `TraineeProfile`, `TrainerProfile`, `Competency`, `Course`, `Module`, `TrainerLibraryResource`, `Enrollment`, `Assessment`, `Question`, `Submission`, `Feedback`, `Certificate`, and `HomepageNotice`.
2. **Authentic MoES / IMD Seed Data ([prisma/seed.ts](file:///d:/VidyaSathi/prisma/seed.ts))**
   - 5 IMD competencies & 5 courses (Doppler Radar Meteorology, Tropical Cyclone Forecasting, Numerical Weather Prediction / BFS, Agrometeorology / GKMS, INSAT-3D/3DR Satellite Meteorology).
   - 6 Trainer Library resources (`VIDEO`, `PPT`, `PDF`, `STUDY_MATERIAL`), baseline + timed subject MCQ assessments with deadlines, 1 sample verifiable certificate (`IMD-CERT-2026-8421`), 6 bilingual homepage notices, and approved + pending demo accounts.
3. **Real Authentication + Approval Gating ([src/lib/auth.ts](file:///d:/VidyaSathi/src/lib/auth.ts), `/api/auth/*`, `/api/admin/approvals`)**
   - Password hashing via per-user salt `scryptSync` + `timingSafeEqual`.
   - HMAC-SHA256 signed HTTP-only cookie (`vs_session`).
   - Signup starts new Trainee/Trainer accounts in `PENDING` status and gates them on `/pending-approval` until approved by an Admin on `/admin`.
   - `/login` includes 1-click Demo Credentials Autofill & Demo Sign In buttons for pre-approved Trainee, Trainer, and Admin accounts.
4. **Bilingual Indian Government Portal Shell & Dynamic Homepage**
   - Header/footer (`VidyaSathi — CAPACITY CONNECT | MoES & IMD`), persistent English/Hindi toggle (`vs_locale` cookie + `localStorage`), dynamic notice filtering, and gated `/trainee`, `/trainer`, `/admin` dashboards.

## Verification

- `npx tsc --noEmit`, `npm run lint`, and `npm run build` all exited 0.
- Live `next start` smoke test verified: `/` (200), `/api/homepage` (5 courses, 5 competencies, 2 approved trainers, 6 resources, 6 notices), unauthenticated redirect (`307 -> /login`), wrong password (`401`), `PENDING` user gating (`307 -> /pending-approval`), real signup -> Admin approval -> unlocked `/trainee` (`200`), `/trainer` (`200`), and Hindi SSR (`lang="hi"`).
