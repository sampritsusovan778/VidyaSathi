# Capacity Connect (VidyaSathi)

## What This Is

Capacity Connect (VidyaSathi) is a centralized web-based Digital Capacity Building and Learning Management Portal built for **SIH PS 26075 — Ministry of Earth Sciences (MoES) & India Meteorological Department (IMD)**. It supports meteorologists, trainees, field observers, trainers, and administrators by unifying secure role-based access (with Admin approval gating), competency gap assessments, personalized LMS course delivery with verifiable QR/PDF certificates, trainer content & library authoring, and Admin/Nodal Officer analytics in a bilingual (English + Hindi) Indian government portal.

## Core Value

Closed-loop capacity building works end-to-end: a Trainee takes a role-based competency baseline quiz, receives an auto-recommended personalized learning path, completes an IMD course to earn a verifiable PDF/QR certificate, and immediately updates the Admin/Nodal Officer's live competency heatmap.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Secure real signup & login (hashed passwords + signed HTTP-only session cookies) across three roles (`TRAINEE`, `TRAINER`, `ADMIN`) with Admin approval status (`PENDING` / `APPROVED` / `REJECTED`) gating dashboard access, plus 1-click Demo Credentials autofill on login
- [ ] Complete relational SQLite/Prisma schema covering Users, TraineeProfile, TrainerProfile, Competencies, Courses, Modules, TrainerLibraryResource, Enrollments, Assessments, Questions, Submissions, Feedback, Certificates, and HomepageNotice
- [ ] Authentic MoES / IMD seed data (Doppler Radar Meteorology, Tropical Cyclone Forecasting, Numerical Weather Prediction, Agrometeorology, Satellite Meteorology)
- [ ] Role-based competency framework and baseline skill-gap quiz that auto-recommends courses and builds personalized learning paths
- [ ] Course and module LMS with structured lessons (recorded lectures, PPTs, PDFs/study materials), progress tracking, and timed MCQ assessments
- [ ] Verifiable PDF/QR certificates generated on course completion with a verification lookup view
- [ ] Trainer/Content Creator workspace to author courses, modules, library resources, quizzes, and map modules to competencies
- [ ] Admin/Nodal Officer analytics dashboard with user approval management, training completion rates, division/cadre competency heatmaps, and compliance tracking
- [ ] Bilingual UI toggle supporting English and Hindi across core portal views and dynamic homepage notices (announcements, notifications, achievements, newly added content)

### Out of Scope

- Production government SSO (e.g., e-Pramaan / Parichay) — demo/local role-based auth keeps the hackathon prototype frictionless
- Live synchronous video conferencing / webinar hosting — v1 focuses on async structured modules and embedded media
- Full peer-to-peer community forum / social Q&A feed — deferred beyond v1 to prioritize the competency → LMS → certificate → analytics loop
- Native mobile offline sync or external SCORM engine — v1 targets a responsive web portal

## Context

- Target organization: **SIH PS 26075 — Ministry of Earth Sciences (MoES) & India Meteorological Department (IMD)** serving trainees, meteorological observers, scientists, trainers, and administrators.
- Delivery context: Hackathon / competition prototype in `d:\VidyaSathi` requiring real authentication + approval gating, a polished Indian government portal UX, realistic IMD/MoES seed data, and zero-friction local setup.
- Localization: Persistent English + Hindi toggle tailored to MoES / IMD capacity building (`VidyaSathi — CAPACITY CONNECT`).

## Constraints

- **Tech stack**: Next.js (App Router, TypeScript, Tailwind CSS) + SQLite with Prisma ORM — single full-stack codebase with zero external database setup
- **Scope**: Hackathon prototype — prioritize end-to-end working flows, clean UX, and realistic seed data over enterprise ops complexity
- **Certificates**: PDF/QR certificates must validate against persisted completion records in the local database

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Next.js App Router + TypeScript + Tailwind + SQLite/Prisma | Zero-setup local DB, fast full-stack API routes, cohesive UI | — Pending |
| Three roles (Learner, Trainer/Content Creator, Admin/Nodal Officer) | Demonstrates full organizational training supply, delivery, and governance loop | — Pending |
| Bilingual English + Hindi UI toggle | Essential for inclusive public-sector capacity building across staff tiers | — Pending |
| Closed-loop Competency Quiz → LMS → QR Certificate → Live Heatmap as Core Value | Creates a clear, measurable hackathon demo storyline | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-16 after initialization*
