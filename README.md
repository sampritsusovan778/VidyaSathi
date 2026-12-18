# VidyaSathi — Capacity Connect (MoES & IMD)

Digital Capacity Building and Learning Management Portal built for **SIH PS 26075 — Ministry of Earth Sciences (MoES) & India Meteorological Department (IMD)** using **Next.js (App Router, TypeScript, Tailwind CSS)**, **Prisma ORM**, **Neon PostgreSQL**, **Vercel**, and **On-Device MediaPipe Edge ML Proctoring**.

## Architecture Highlights

- **Dedicated Role Portals:** Separated sign-in and registration workflows under `/login` (`/login/trainee`, `/login/trainer`, `/login/admin`) and `/signup` (`/signup/trainee`, `/signup/trainer`) with Admin approval gating (`PENDING` / `APPROVED` / `REJECTED`).
- **Closed-Loop Competency LMS:** Baseline competency diagnostic, auto-recommended IMD courses, trainer library with live Video/PPT/PDF/Study Material preview, verifiable QR/PDF certificates (`/verify/[code]`, `/certificates/[code]`), competency mapping engine, and Admin live analytics.
- **On-Device Edge ML Proctoring:** `@mediapipe/tasks-vision` (`blaze_face_short_range.tflite`) runs client-side inside the browser (local `/mediapipe/*` assets with pinned CDN fallback) alongside fullscreen lock, copy/paste blocking, and 3-strike tab-switch auto-submission — zero webcam frames leave the trainee's device.

## Quick Local Setup

1. **Copy environment template**

   ```bash
   cp .env.example .env
   ```

   Configure `DATABASE_URL` with your Neon PostgreSQL connection string (`?sslmode=require`) and replace `SESSION_SECRET` with a strong random secret (e.g., `openssl rand -hex 32`).

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Generate Prisma client, push schema & seed IMD/MoES data**

   ```bash
   npx prisma generate
   npx prisma db push
   npx prisma db seed
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` (or `npx next dev -p 3001` if port `3000` is occupied).

## Demo Credentials

Each role portal (`/login/trainee`, `/login/trainer`, `/login/admin`) provides 1-click **Demo Credentials** autofill buttons for pre-seeded evaluation accounts (password: `Demo@IMD2026`):

- **Trainee (`/login/trainee`):** `trainee@imd.gov.in`
- **Pending Trainee (for approval-gating demo, `/login/trainee`):** `vikram.pending@imd.gov.in`
- **Trainer (`/login/trainer`):** `trainer@imd.gov.in`
- **Admin / Nodal Officer (`/login/admin`):** `admin@imd.gov.in`
- **Public QR Certificate Verification:** `/verify/IMD-CERT-2026-8421`
