# HaqDesk

> **Turn a 30-second Hinglish/regional voice rant into a legally cited Nodal Officer escalation + NCH filing packet. Zero bank logins, zero sensitive uploads.**

Built for **Sarvam Year-End Hackathon — Track 05: *Stop Procrastinating***.

## Architecture Overview
- **`web/`** — Next.js (App Router) + TypeScript + Tailwind CSS (Port `3000`)
- **`api/`** — NestJS + TypeScript + Prisma + PostgreSQL 16 (`pg_trgm`) (Port `4000`)
- **AI Pipeline (`AI_PROVIDER=sarvam | auto | free_fallback`):**
  1. **Sarvam Dictate** (`POST /v2/dictate`) — Converts Hinglish/regional voice rants into structured complaint facts with Indian brand vocabulary.
  2. **Sarvam Prism** (`POST /v2/systemone`) — 44ms decision gate (`RED` / `YELLOW` / `GREEN`) + Indian consumer law classification (`DGCA_CAR`, `ECOMMERCE_RULES_2020`, `CPA_2019_WARRANTY`, `TRAI_TELECOM`, `RBI_OMBUDSMAN`).
  3. **Zero-Hallucination Lookup (PostgreSQL)** — Fetches deterministic legal clauses (`legal_playbooks`) and verified Grievance/Nodal Officer emails (`brand_nodal_officers`).

## Local Setup

1. **Start PostgreSQL 16:**
   ```bash
   docker compose up -d
   ```

2. **Configure & Start Backend (`api/`):**
   ```bash
   cd api
   cp .env.example .env
   # Add your SARVAM_API_KEY in api/.env
   npm install
   npx prisma db push
   npx ts-node prisma/seed.ts
   npm run start:dev
   ```

3. **Start Frontend (`web/`):**
   ```bash
   cd web
   npm install
   npm run dev
   ```

4. Open `http://localhost:3000` and test with the mic, **"Type Instead"**, or the 1-click **IndiGo ₹8,400 Forced Voucher** sample.
