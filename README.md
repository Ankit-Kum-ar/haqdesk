# HaqDesk

> **Turn a 30-second Hinglish/regional voice rant (or an optional ticket/invoice PDF) into a legally cited Nodal Officer escalation + NCH filing packet. Zero bank logins, zero sensitive uploads.**

Built for **Sarvam Year-End Hackathon — Track 05: *Stop Procrastinating***.

---

## 1. Problem Statement & Market Evidence
In India, consumer protection laws are remarkably strong, yet everyday consumers abandon **₹2,000–₹25,000+** in genuine stuck refunds every year due to **life-admin procrastination**. After a 10-hour workday, nobody has the energy to research exact legal clauses (`DGCA CAR`, `E-Commerce Rules 2020`, `CPA 2019`, `TRAI`, `RBI Ombudsman`), dig up a company's official Grievance/Nodal Officer email, draft a formal legal notice, and fill out the National Consumer Helpline (NCH) portal.

* **PIB Official Data (July–Aug 2025):** NCH facilitated **₹7.14 crore** in refunds across 10,373 grievances in just 2 months (E-Commerce #1, Travel & Airlines #2).
* **5 Real-World Indian Sectors Covered:** Airlines (`DGCA_CAR`), E-Commerce & Quick-Comm (`ECOMMERCE_RULES_2020`), Appliances & Warranty (`CPA_2019_WARRANTY`), Telecom & Broadband (`TRAI_TELECOM`), and Banking/UPI (`RBI_OMBUDSMAN`).

---

## 2. System Architecture

```mermaid
flowchart TD
    U["Next.js Studio (Port 3000)\n30s Mic (Auto-Stop) | Type | Attach Invoice"] -->|"Server-Side Proxy"| API["NestJS Backend (Port 4000)"]
    API -->|"Optional PDF/Image (In-Memory)"| DOC["Document AI\nExtract Brand, PNR, Amount"]
    API -->|"Voice Audio"| DIC["Sarvam Dictate\n(Fallback: Saaras v4)"]
    DOC -->|"Auto-Merge Facts"| GATE
    DIC -->|"PII Scrubbed JSON"| GATE["Sarvam Prism (44ms)\n3-State Gate + Law Router"]
    GATE -->|"RED (Out of Scope)"| RED["Stop (₹0 Burn)\nCybercrime 1930"]
    GATE -->|"YELLOW (Missing Brand)"| YEL["/quick-fix\n150-Brand Sector Chips"]
    YEL -->|"1 Tap"| DB
    GATE -->|"GREEN"| DB["PostgreSQL 16 (pg_trgm)\nLegal Playbooks + 150 Brands"]
    DB -->|"Unlisted Brand"| LLM["Sarvam 105B (max_tokens=4096)\nEmail <=1000 chars + NCH Packet"]
    DB -->|"Verified Brand"| LLM
    LLM -->|"spoken_summary"| TR["Mayura / Sarvam Translate\n(10 Indian Languages)"]
    TR --> TTS["Bulbul v4 Flash (TTS)\nWaveSurfer.js Player"]
    LLM --> ACT["/case/[slug]\nGmail Web + mailto: + NCH 1915"]
```

---

## 3. 7 Sarvam AI Products Wired
1. **Sarvam Dictate (`POST /v2/dictate`)** — Converts Hinglish & regional voice rants into structured English JSON with custom Indian brand/legal vocabulary.
2. **Saaras v4 (`saaras:v4`)** — Automatic ASR fallback (`mode: translate`) if `Dictate` ever returns a degraded response.
3. **Sarvam Prism (`POST /v2/systemone`)** — 44ms decision gate (`RED` / `YELLOW` / `GREEN`), escalation stage classifier, and Indian consumer law router.
4. **Sarvam 105B (`sarvam-105b`, `max_tokens: 4096`)** — Drafts formal English legal escalation emails (`<= 1,000` chars), NCH filing packets, and resolves unlisted brand domains.
5. **Mayura / Sarvam Translate (`mayura:v1`)** — Translates `spoken_summary` accurately across 10 Indian languages.
6. **Bulbul v4 Flash (`bulbul:v4-flash`)** — Speaks the regional `spoken_summary` back to the user via an interactive **WaveSurfer.js** player.
7. **Document AI (`POST /api/cases/extract-document`)** — Extracts `primary_brand`, `order_id`, and `amount_inr` from uploaded PDF/image tickets and invoices in-memory (never stored) and merges them into the case pipeline.

---

## 4. API Endpoints & Database Schema
* **`POST /api/cases/analyze`** — Accepts `multipart/form-data` (`audio` + optional `brand_override`, `order_id`, `amount_inr`, `language_hint`) or JSON `{ text }`.
* **`POST /api/cases/extract-document`** — Accepts `multipart/form-data` (`file` <= 5MB, `pdf`/`png`/`jpeg`/`webp`) and returns `{ primary_brand, order_id, amount_inr }`.
* **PostgreSQL 16 (`pg_trgm`):** `legal_playbooks` (5 Indian laws), `brand_nodal_officers` (**150+ Indian brands** with `aliases[]` + `pg_trgm` fuzzy search), `cases`, and `sla_reminders`.

---

## 5. Engineering Edge Cases Solved
* **Invoice + Voice Auto-Merge:** Attaching an IndiGo PDF and saying *"Meri flight cancel ho gayi"* merges `IndiGo`, `PNR`, and `INR` automatically, skipping `/quick-fix`.
* **`mailto:` 2,000-Char Truncation:** `Sarvam 105B` drafts are strictly capped at `<= 1,000` chars via Zod + `.slice(0, 1000)`.
* **`105B` `<think>` & Truncation Guard:** Enforces `max_tokens: 4096` and strips `<think>...</think>` blocks before `JSON.parse()`.
* **Accidental PII Scrubber:** Regex scrubs 16-digit cards, 12-digit Aadhaar, and 6-digit OTPs before DB/LLM calls.
* **30s Mic Auto-Stop & 5MB File Guard:** Client-side `MediaRecorder` auto-stops at 30s; file uploads validate MIME & size before hitting the backend.
* **Zero Dead-Ends:** Unlisted brands fall back to `105B` domain lookup or **National Consumer Helpline (`consumerhelpline.gov.in` / `1915`)**.

---

## 6. 10 Supported Indian Languages
`hi-IN` (Hindi/Hinglish), `ta-IN` (Tamil), `te-IN` (Telugu), `kn-IN` (Kannada), `ml-IN` (Malayalam), `bn-IN` (Bengali), `mr-IN` (Marathi), `gu-IN` (Gujarati), `or-IN`/`od-IN` (Odia), `pa-IN` (Punjabi).

---

## 7. Local Setup & Testing
```bash
# 1. Start PostgreSQL 16
docker compose up -d

# 2. Backend (api/)
cd api
cp .env.example .env   # Add SARVAM_API_KEY
npm install
npx prisma db push
npx ts-node prisma/seed.ts
npm run start:dev

# 3. Frontend (web/)
cd ../web
npm install
npm run dev
```
Open `http://localhost:3000` to test Voice, Invoice Auto-Merge (`sample_indigo_invoice.pdf`), `/quick-fix` (`YELLOW`), and `RED` gate.
