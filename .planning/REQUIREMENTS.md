# Requirements: Capacity Connect (VidyaSathi)

**Defined:** 2026-12-16
**Core Value:** Closed-loop capacity building works end-to-end: a Learner takes a role-based competency baseline quiz, receives an auto-recommended personalized learning path, completes a course to earn a verifiable PDF/QR certificate, and immediately updates the Admin/Nodal Officer's live competency heatmap.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Foundation & Personas

- [x] **FOUND-01**: SQLite/Prisma database schema and idempotent seed script populate departments, cadres, competencies, courses, modules, quizzes, and demo users
- [x] **FOUND-02**: User can switch or log in seamlessly across Learner, Trainer/Content Creator, and Admin/Nodal Officer personas with persisted active session
- [x] **FOUND-03**: Role-aware navigation shell routes each persona to their dedicated workspace (Learner Portal, Trainer Studio, Nodal Officer Dashboard)

### Bilingual Localization

- [x] **I18N-01**: User can toggle interface language between English and Hindi from any page with preference persisted across browser reloads
- [x] **I18N-02**: Core portal UI labels, competency domains, and seeded course metadata render cleanly in both English and Hindi

### Competency & Personalized Learning

- [x] **COMP-01**: Learner can take a role-based competency baseline quiz tailored to their department and cadre
- [x] **COMP-02**: System scores responses against target role benchmarks and displays per-competency skill-gap levels
- [x] **COMP-03**: System auto-recommends courses and generates a prioritized personalized learning path addressing identified skill gaps
- [x] **COMP-04**: Learner competency proficiency updates automatically when linked courses are completed

### Learning Management System (LMS)

- [x] **LMS-01**: Learner can browse, search, and filter courses by competency domain, department, and enrollment/completion status
- [x] **LMS-02**: Learner can open a course, consume structured modules (video/reading/SOP brief), and persist module-by-module completion progress
- [x] **LMS-03**: Learner can take an end-of-course assessment quiz with instant scoring and pass/fail evaluation

### Trainer / Content Creator Studio

- [x] **TRN-01**: Trainer can create and edit courses with bilingual metadata and map them to target competencies and cadres
- [x] **TRN-02**: Trainer can add, edit, and order structured learning modules inside a course
- [x] **TRN-03**: Trainer can create multiple-choice assessment questions and configure the passing score threshold

### Verifiable Certification

- [x] **CERT-01**: System automatically creates a persisted certificate record with a unique verification code when a learner passes a course
- [x] **CERT-02**: Learner can view and export/print a formatted PDF certificate containing an embedded verification QR code
- [x] **CERT-03**: Anyone can validate a certificate via QR link or verification ID lookup backed by real database records

### Nodal Officer Analytics & Demo Readiness

- [x] **ANLY-01**: Admin/Nodal Officer can view live KPIs for active learners, course enrollments, completion rate, and issued certificates
- [x] **ANLY-02**: Admin/Nodal Officer can inspect a live department/cadre × competency heatmap that reflects baseline quizzes and course completions
- [x] **ANLY-03**: Admin/Nodal Officer can monitor training compliance across departments and filter gaps by cadre or competency
- [x] **DEMO-01**: Complete closed-loop demo flow (Baseline Quiz → Learning Path → Course Completion → QR Certificate → Live Heatmap update) works seamlessly on seeded data

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Knowledge Sharing & Collaboration

- **KNOW-01**: Peer Q&A forum and mentor matching across departments
- **KNOW-02**: Community-submitted SOP repository with peer review and upvoting

### Enterprise & Government Integrations

- **INT-01**: Production SSO integration (e-Pramaan / Parichay / OAuth2)
- **INT-02**: SCORM / xAPI package import and offline mobile sync

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Production government SSO / Aadhaar auth | Frictionless local/demo persona switching maximizes hackathon demo reliability |
| Live video conferencing / synchronous webinars | v1 delivers async structured modules and embedded media cleanly |
| Full peer community Q&A social feed | Deferred to v2 so v1 stays laser-focused on the competency → LMS → certificate → analytics loop |
| Native mobile offline app / SCORM ingestion | Responsive Next.js web portal covers desktop and mobile browsers for v1 |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| FOUND-01 | Phase 1 | Complete |
| FOUND-02 | Phase 1 | Complete |
| FOUND-03 | Phase 1 | Complete |
| I18N-01 | Phase 1 | Complete |
| I18N-02 | Phase 1 | Complete |
| COMP-01 | Phase 2 | Complete |
| COMP-02 | Phase 2 | Complete |
| COMP-03 | Phase 2 | Complete |
| COMP-04 | Phase 2 | Complete |
| LMS-01 | Phase 3 | Complete |
| LMS-02 | Phase 3 | Complete |
| LMS-03 | Phase 3 | Complete |
| TRN-01 | Phase 3 | Complete |
| TRN-02 | Phase 3 | Complete |
| TRN-03 | Phase 3 | Complete |
| CERT-01 | Phase 3 | Complete |
| CERT-02 | Phase 3 | Complete |
| CERT-03 | Phase 3 | Complete |
| ANLY-01 | Phase 4 | Complete |
| ANLY-02 | Phase 4 | Complete |
| ANLY-03 | Phase 4 | Complete |
| DEMO-01 | Phase 4 | Complete |

**Coverage:**
- v1 requirements: 22 total
- Mapped to phases: 22
- Unmapped: 0 ✓

---
*Requirements defined: 2026-12-16*
*Last updated: 2026-12-16 after initial definition and roadmap mapping*
