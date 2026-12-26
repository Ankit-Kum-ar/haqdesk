# HaqDesk

> **Turn a 30-second Hinglish/regional voice rant into a legally cited Nodal Officer escalation + NCH filing packet. Zero bank logins, zero sensitive uploads.**

Built for **Sarvam Year-End Hackathon — Track 05: *Stop Procrastinating***.

---

## The Problem
In India, consumer protection laws are strong, yet everyday consumers abandon **₹2,000–₹25,000+** in genuine stuck refunds every year due to **life-admin procrastination**. After a long workday, nobody has the energy to research the exact legal clause (`DGCA CAR`, `E-Commerce Rules 2020`, `CPA 2019`, `TRAI`, `RBI Ombudsman`), dig up a company's official Grievance/Nodal Officer email, draft a formal legal notice, and fill out the National Consumer Helpline (NCH) portal.

## The Solution
**HaqDesk** eliminates consumer-grievance procrastination in under 30 seconds:
1. **Speak or Type in Your Language:** Record a 30-second voice rant in Hindi, Hinglish, or 10 Indian languages (or type / use 1-click samples).
2. **44ms Law & 3-State Gate (`Sarvam Prism`):**
   - **`GREEN`:** Valid consumer dispute $\rightarrow$ generates formal English legal email (`<= 1,000` chars), NCH filing packet, and regional voice summary.
   - **`YELLOW` (`/quick-fix`):** Missing brand $\rightarrow$ queries our **150+ brand PostgreSQL DB** to show *only* relevant sector brands (e.g., AC brands for an AC warranty issue).
   - **`RED`:** Out-of-scope / personal dispute $\rightarrow$ stops immediately (₹0 extra burn) and routes to `cybercrime.gov.in` (`1930`).
3. **1-Click Send & Zero Dead-Ends:** Open in **Gmail Web**, **`mailto:`**, or **1-Click Copy** — with automatic **National Consumer Helpline (`consumerhelpline.gov.in` / `1915`)** fallback for any unlisted brand.

---

## 4 Sarvam AI Products Wired
1. **Sarvam Dictate (`POST /v2/dictate`)** — Converts Hinglish & regional voice rants into structured English JSON with custom Indian brand/legal vocabulary.
2. **Sarvam Prism (`POST /v2/systemone`)** — 44ms decision gate (`RED` / `YELLOW` / `GREEN`), escalation stage classifier, and Indian consumer law router (`DGCA_CAR`, `ECOMMERCE_RULES_2020`, `CPA_2019_WARRANTY`, `TRAI_TELECOM`, `RBI_OMBUDSMAN`).
3. **Sarvam 105B (`sarvam-105b`, `max_tokens: 4096`)** — Drafts formal English legal escalation emails (`<= 1,000` chars for `mailto:` compatibility), NCH filing packets, and a 2–3 line regional `spoken_summary`.
4. **Bulbul v4 Flash (TTS)** — Speaks the regional `spoken_summary` back to the user in their own language via an interactive **WaveSurfer.js** player.

## 10 Supported Indian Languages
`hi-IN` (Hindi/Hinglish), `ta-IN` (Tamil), `te-IN` (Telugu), `kn-IN` (Kannada), `ml-IN` (Malayalam), `bn-IN` (Bengali), `mr-IN` (Marathi), `gu-IN` (Gujarati), `or-IN`/`od-IN` (Odia), `pa-IN` (Punjabi).

## Architecture Overview
- **`web/`** — Next.js (App Router) + TypeScript + Tailwind CSS + WaveSurfer.js (Port `3000`)
- **`api/`** — NestJS + TypeScript + Prisma + PostgreSQL 16 (`pg_trgm`) (Port `4000`)
- **Zero-Hallucination Lookup (PostgreSQL)** — Deterministic `legal_playbooks` + **150 Indian brands** in `brand_nodal_officers` (`aliases[]` + `pg_trgm` fuzzy search).

---

## Local Setup & Testing

1. **Start PostgreSQL 16:**
   ```bash
   docker compose up -d
   ```

2. **Configure, Seed (150 Brands) & Start Backend (`api/`):**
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

4. **Test End-to-End (`http://localhost:3000`):**
   - **`GREEN`:** Click *"Try IndiGo ₹8,400 Forced Voucher"* or record a voice rant $\rightarrow$ `/case/[slug]` with law clause, Nodal email, `<= 1,000` char email, `WaveSurfer.js` audio player, and Gmail/`mailto:`/Copy buttons.
   - **`YELLOW`:** *"Mera AC warranty mein hai, 10 din se kharab pada hai"* $\rightarrow$ `/quick-fix` with AC brands (`LG`, `Hitachi`, `Croma`, `Carrier`, etc.).
   - **`RED`:** *"Mere dost ne 5000 udhaar nahi diye"* $\rightarrow$ `cybercrime.gov.in` (`1930`) guidance.
