# VidyaSathi — Capacity Connect (MoES & IMD)

Digital Capacity Building and Learning Management Portal built for **SIH PS 26075 — Ministry of Earth Sciences (MoES) & India Meteorological Department (IMD)** using Next.js (App Router, TypeScript, Tailwind CSS) and SQLite + Prisma ORM.

## Quick Local Setup

1. **Copy environment template**

   ```bash
   cp .env.example .env
   ```

   Update `SESSION_SECRET` in `.env` with a strong random secret before production use (e.g., `openssl rand -hex 32`).

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Push Prisma schema & seed IMD/MoES data**

   ```bash
   npx prisma db push
   npx prisma db seed
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` (or `npx next dev -p 3001` if port `3000` is occupied).

## Demo Credentials

On `/login`, 1-click **Demo Credentials** buttons autofill pre-approved evaluation accounts (`Demo@IMD2026`):

- **Trainee:** `trainee@imd.gov.in`
- **Trainer:** `trainer@imd.gov.in`
- **Admin (Nodal Officer):** `admin@imd.gov.in`
- **Pending Trainee (for approval-gating demo):** `vikram.pending@imd.gov.in`
- **Public QR Certificate Verification:** `/verify/IMD-CERT-2026-8421`
