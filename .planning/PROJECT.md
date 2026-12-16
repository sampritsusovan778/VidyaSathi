# Capacity Connect (VidyaSathi)

## What This Is

Capacity Connect (VidyaSathi) is a centralized web-based Digital Capacity Building and Learning Management Portal built for government and public-sector organizations—supporting civil servants, educators, and field staff. It unifies role-based competency gap assessments, personalized LMS course delivery with verifiable QR/PDF certificates, trainer content authoring, and Nodal Officer analytics in a bilingual (English + Hindi) web platform.

## Core Value

Closed-loop capacity building works end-to-end: a Learner takes a role-based competency baseline quiz, receives an auto-recommended personalized learning path, completes a course to earn a verifiable PDF/QR certificate, and immediately updates the Admin/Nodal Officer's live competency heatmap.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Three-role portal experience: Learner (official/staff), Trainer/Content Creator, and Admin/Nodal Officer
- [ ] Role-based competency framework and baseline skill-gap quiz that auto-recommends courses and builds personalized learning paths
- [ ] Course and module LMS with structured lessons (video/document/quiz), progress tracking, and completion assessments
- [ ] Verifiable PDF/QR certificates generated on course completion with a verification lookup view
- [ ] Trainer/Content Creator workspace to author courses, modules, quizzes, and map modules to competencies
- [ ] Admin/Nodal Officer analytics dashboard with training completion rates, department/cadre competency heatmaps, and compliance tracking
- [ ] Bilingual UI toggle supporting English and Hindi across core portal views
- [ ] Realistic public-sector seed data enabling immediate end-to-end hackathon demonstration

### Out of Scope

- Production government SSO (e.g., e-Pramaan / Parichay) — demo/local role-based auth keeps the hackathon prototype frictionless
- Live synchronous video conferencing / webinar hosting — v1 focuses on async structured modules and embedded media
- Full peer-to-peer community forum / social Q&A feed — deferred beyond v1 to prioritize the competency → LMS → certificate → analytics loop
- Native mobile offline sync or external SCORM engine — v1 targets a responsive web portal

## Context

- Target audience: Government and public-sector capacity building (civil servants, educators, field staff) across departments and cadres.
- Delivery context: Hackathon / competition prototype in `d:\VidyaSathi` requiring a polished, cohesive end-to-end demo backed by real local persistence and realistic seed data.
- Localization: English + Hindi toggle tailored to Indian public-sector capacity building (`VidyaSathi`).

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
