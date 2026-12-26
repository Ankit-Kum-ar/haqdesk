# HaqDesk

> **Turn a 30-second Hinglish/regional voice rant into a legally cited Nodal Officer escalation + NCH filing packet. Zero bank logins, zero sensitive uploads.**

Built for **Sarvam Year-End Hackathon — Track 05: *Stop Procrastinating***.

## 4 Sarvam AI Products Wired
1. **Sarvam Dictate (`POST /v2/dictate`)** — Converts Hinglish & regional voice rants into structured JSON with custom Indian brand/legal vocabulary.
2. **Sarvam Prism (`POST /v2/systemone`)** — 44ms decision gate (`RED` / `YELLOW` / `GREEN`), escalation stage classifier, and Indian consumer law router (`DGCA_CAR`, `ECOMMERCE_RULES_2020`, `CPA_2019_WARRANTY`, `TRAI_TELECOM`, `RBI_OMBUDSMAN`).
3. **Sarvam 105B (`sarvam-105b`)** — Drafts formal English legal escalation emails (`<= 1,000` chars for `mailto:` compatibility), NCH filing packets, and a 2-line regional `spoken_summary`.
4. **Bulbul v4 Flash (TTS)** — Speaks the 2-line `spoken_summary` back to the user in their own Indian language.

## 10 Supported Indian Languages
`hi-IN` (Hindi/Hinglish), `ta-IN` (Tamil), `te-IN` (Telugu), `kn-IN` (Kannada), `ml-IN` (Malayalam), `bn-IN` (Bengali), `mr-IN` (Marathi), `gu-IN` (Gujarati), `or-IN`/`od-IN` (Odia), `pa-IN` (Punjabi).

## Architecture Overview
- **`web/`** — Next.js (App Router) + TypeScript + Tailwind CSS (Port `3000`)
- **`api/`** — NestJS + TypeScript + Prisma + PostgreSQL 16 (`pg_trgm`) (Port `4000`)
- **Zero-Hallucination Lookup (PostgreSQL)** — Deterministic `legal_playbooks` + **Top 50 Indian brands** in `brand_nodal_officers` (`aliases[]` + `pg_trgm` fuzzy search).

## Local Setup & Testing

1. **Start PostgreSQL 16:**
   ```bash
   docker compose up -d
   ```

2. **Configure, Seed & Start Backend (`api/`):**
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

4. **Test End-to-End:**
   - Open `http://localhost:3000` and click **"Try IndiGo ₹8,400 Forced Voucher"** or record a 30s voice rant.
   - Verify the `/case/[slug]` command center shows the legal clause, Nodal Officer email, `<= 1,000` char email draft, `Bulbul v4 Flash` audio player, and Gmail/`mailto:`/Copy buttons.
