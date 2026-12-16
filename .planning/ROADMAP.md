# Roadmap: Capacity Connect (VidyaSathi)

## Overview

Capacity Connect (VidyaSathi) is built across four focused vertical-MVP phases in Next.js (App Router, TypeScript, Tailwind CSS) and SQLite/Prisma. Phase 1 establishes the local database, realistic public-sector seed data, three-role workspace shell, and English/Hindi localization. Phase 2 delivers the competency baseline quiz and personalized learning path engine. Phase 3 ships the full LMS delivery, Trainer authoring studio, and verifiable PDF/QR certification. Phase 4 adds the live Nodal Officer competency heatmap and compliance analytics, closing the end-to-end hackathon demo loop.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3, 4): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

- [x] **Phase 1: Foundation, Personas & Bilingual Shell** - Next.js + Prisma/SQLite data model, public-sector seed data, three-role switcher, and English/Hindi UI toggle
- [x] **Phase 2: Competency Baseline & Personalized Learning Paths** - Role-based baseline diagnostic quiz, skill-gap scoring, and auto-recommended learning paths
- [ ] **Phase 3: LMS Delivery, Trainer Studio & QR Certification** - Course catalog, module player, course assessments, Trainer authoring studio, and verifiable PDF/QR certificates
- [ ] **Phase 4: Nodal Officer Analytics & Closed-Loop Polish** - Live department/cadre competency heatmap, compliance tracking, and end-to-end demo verification

## Phase Details

### Phase 1: Foundation, Personas & Bilingual Shell
**Goal**: Establish the Next.js + SQLite/Prisma backbone with realistic seeded public-sector data, frictionless three-role switching, and persistent English/Hindi localization.
**Mode:** mvp
**UI hint**: yes
**Depends on**: Nothing (first phase)
**Requirements**: [FOUND-01, FOUND-02, FOUND-03, I18N-01, I18N-02]
**Success Criteria** (what must be TRUE):
  1. Running the local dev server serves a styled Capacity Connect (VidyaSathi) portal backed by a seeded SQLite database with departments, cadres, competencies, courses, and sample users.
  2. User can switch between Learner, Trainer/Content Creator, and Admin/Nodal Officer personas and land in the corresponding role workspace with persisted active context.
  3. User can toggle between English and Hindi from any screen and see navigation, labels, competencies, and seeded course titles switch languages immediately and persist across reloads.
**Plans**: TBD

### Phase 2: Competency Baseline & Personalized Learning Paths
**Goal**: Enable Learners to assess their role-specific competency baseline, visualize skill gaps against benchmarks, and receive auto-recommended personalized learning paths.
**Mode:** mvp
**UI hint**: yes
**Depends on**: Phase 1
**Requirements**: [COMP-01, COMP-02, COMP-03, COMP-04]
**Success Criteria** (what must be TRUE):
  1. Learner can launch and submit a role-based competency baseline quiz tailored to their department and cadre.
  2. Learner immediately sees per-competency baseline scores compared against target role benchmarks with clear skill-gap highlights.
  3. System generates a prioritized personalized learning path of recommended courses mapped to the learner's skill gaps, and updates competency proficiency when linked courses are completed.
**Plans**: TBD

### Phase 3: LMS Delivery, Trainer Studio & QR Certification
**Goal**: Deliver full course consumption, Trainer content authoring, end-of-course assessments, and verifiable PDF/QR certificate issuance.
**Mode:** mvp
**UI hint**: yes
**Depends on**: Phase 2
**Requirements**: [LMS-01, LMS-02, LMS-03, TRN-01, TRN-02, TRN-03, CERT-01, CERT-02, CERT-03]
**Success Criteria** (what must be TRUE):
  1. Learner can filter courses, step through structured modules with persisted progress, and pass an end-of-course quiz.
  2. Trainer/Content Creator can create or edit a course, add ordered modules and quiz questions, map target competencies, and publish it so Learners immediately see it in the catalog.
  3. Passing a course issues a persisted certificate with a unique ID and embedded QR code that can be printed/exported as PDF and validated via the verification route.
**Plans**: TBD

### Phase 4: Nodal Officer Analytics & Closed-Loop Polish
**Goal**: Equip Admin/Nodal Officers with live organizational training analytics and competency heatmaps, and polish the full closed-loop hackathon demo.
**Mode:** mvp
**UI hint**: yes
**Depends on**: Phase 3
**Requirements**: [ANLY-01, ANLY-02, ANLY-03, DEMO-01]
**Success Criteria** (what must be TRUE):
  1. Admin/Nodal Officer views accurate live KPIs (active learners, enrollments, completion rate, certificates issued) and compliance status filterable by department/cadre.
  2. Department/cadre × competency heatmap reflects a Learner's newly completed baseline quiz or course completion immediately upon refresh without manual recalculation.
  3. Complete closed-loop demo flow (Baseline Quiz → Personalized Path → Course Completion → QR Certificate → Live Heatmap update) runs cleanly end-to-end on a clean build.
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation, Personas & Bilingual Shell | 1/1 | Complete | 2026-12-16 |
| 2. Competency Baseline & Personalized Learning Paths | 1/1 | Complete | 2026-12-16 |
| 3. LMS Delivery, Trainer Studio & QR Certification | 1/1 | Complete | 2026-12-16 |
| 4. Nodal Officer Analytics & Closed-Loop Polish | 1/1 | Complete | 2026-12-16 |
