# HaqDesk — Day 1 Technical Execution Plan (25 Dec)

> **Target Window:** 7:15 PM – 9:15 PM IST (2-Hour Focused Sprint)  
> **Primary Objective:** Push a clean **PUBLIC** GitHub monorepo with **2 live Sarvam APIs (`Dictate` + `Sarvam Prism`)**, PostgreSQL seeded with 5 Indian laws + 10 starter brands, a working Next.js test UI, and submit the **`Started` (5 pts)** milestone + **Day 1 X Post**.  
> **Rule for Tonight:** Do **NOT** build Auth.js, Cron jobs, Cowork, or all 14 edge cases tonight. Focus strictly on a working, verifiable vertical slice.

---

## 1. Monorepo Initialization (7:15 PM – 7:35 PM)

Create a **PUBLIC** GitHub repository named `haqdesk` and initialize this exact folder structure:

```text
haqdesk/
├── HAQDESK_COMPLETE_CONTEXT.md     # Master spec (already in root)
├── DAY1_TECHNICAL_EXECUTION.md     # This file
├── README.md                       # Clean problem + architecture + setup
├── docker-compose.yml              # PostgreSQL 16 (with pg_trgm)
├── api/                            # NestJS Backend (Port 4000)
│   ├── .env
│   ├── .env.example
│   ├── Dockerfile                  # Alpine + ffmpeg (for Day 2/3 audio norm)
│   └── src/
│       ├── main.ts                 # CORS enabled for http://localhost:3000
│       ├── prisma/                 # PrismaService + schema.prisma + seed.ts
│       ├── ai/
│       │   ├── ai-provider.interface.ts
│       │   ├── ai-provider.factory.ts
│       │   ├── sarvam.provider.ts  # Dictate + Prism wired tonight
│       │   └── fallback.provider.ts # Stub tonight, wire Groq/OpenRouter Day 2
│       └── cases/
│           ├── cases.controller.ts # POST /api/cases/analyze
│           ├── cases.service.ts    # 3-State Gate + Postgres Law/Brand Lookup
│           └── dto/analyze-case.dto.ts
└── web/                            # Next.js App Router + Tailwind (Port 3000)
    └── src/app/
        ├── page.tsx                # Landing + Sample Button + Mic/Text Input
        └── components/
            └── CasePreviewCard.tsx # Shows Brand, Law Clause & Nodal Email
```

### Mandatory Day 1 CLI Commands
```bash
# 1. Install Sarvam official agent skills (prevents wrong SDK syntax)
npx skills add sarvamai/skills

# 2. Spin up local PostgreSQL
docker-compose up -d
```

### `docker-compose.yml` (Root)
```yaml
version: '3.9'
services:
  postgres:
    image: postgres:16-alpine
    container_name: haqdesk_db
    restart: unless-stopped
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: haqdesk
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
volumes:
  pgdata:
```

### `api/.env` (Day 1 Keys)
```env
PORT=4000
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/haqdesk?schema=public"
AI_PROVIDER="sarvam"
SARVAM_API_KEY="your_sarvam_indus_api_key_here"
```

---

## 2. Database Schema & Day 1 Seed (7:35 PM – 7:55 PM)

Enable `pg_trgm` and create the 4 core tables (`legal_playbooks`, `brand_nodal_officers`, `cases`, `sla_reminders`) using Prisma or raw SQL migration.

### Day 1 Minimum Seed (`api/prisma/seed.ts`)
1. **Seed all 5 `legal_playbooks`:**
   * `DGCA_CAR` (Airlines — 7-day card refund, no forced voucher)
   * `ECOMMERCE_RULES_2020` (Rule 4 — 48h mandatory acknowledgement, 30d resolution)
   * `CPA_2019_WARRANTY` (Deficiency in service / defective goods)
   * `TRAI_TELECOM` (Appellate Authority redressal)
   * `RBI_OMBUDSMAN` (Integrated Ombudsman Scheme 2021)
2. **Seed 10 Starter Indian Brands in `brand_nodal_officers`:**
   * Airlines: `IndiGo`, `Air India`
   * E-Commerce: `Amazon`, `Flipkart`, `Swiggy`, `Zepto`
   * Appliances: `LG`, `Samsung`
   * Telecom/Banking: `Airtel`, `HDFC Bank`
   *(Expand to Top 50 brands on Day 2.)*

---

## 3. Backend Vertical Slice — NestJS + 2 Sarvam APIs (7:55 PM – 8:35 PM)

### A. `AiProviderFactory` (`api/src/ai/`)
Define a clean interface so `AI_PROVIDER=sarvam | auto | free_fallback` works without touching business logic:
```ts
export interface IAiProvider {
  extractFactsFromAudio(fileBuffer: Buffer, mimeType: string): Promise<ExtractedFacts>;
  extractFactsFromText(text: string): Promise<ExtractedFacts>;
  classifyLawAndGate(facts: ExtractedFacts): Promise<PrismDecision>;
}
```

### B. Wire Sarvam Product #1 (`Dictate`) & #2 (`Sarvam Prism`)
* **`POST /api/cases/analyze`** (accepts `multipart/form-data` with optional `audio` file OR JSON `text` field for "Type Instead"):
  1. If `audio` is present $\rightarrow$ call **Sarvam `Dictate`** (`POST /v2/dictate`) with Indian brand vocabulary (`IndiGo`, `Amazon`, `PNR`, `DGCA`, `NCH`) to get `{ primary_brand, booking_platform, amount_inr, issue, order_id, detected_language }`.
  2. Call **Sarvam `Prism`** (`POST /v2/systemone`) to classify:
     * `is_valid_grievance` (`yes` / `no`)
     * `law_code` (`DGCA_CAR`, `ECOMMERCE_RULES_2020`, `CPA_2019_WARRANTY`, `TRAI_TELECOM`, `RBI_OMBUDSMAN`, `OUT_OF_SCOPE_NON_CONSUMER`)
  3. **3-State Gate Logic:**
     * **RED** (`is_valid_grievance === false` or `OUT_OF_SCOPE_NON_CONSUMER`) $\rightarrow$ Return `{ gate: 'RED', message, redirect_url }` immediately (₹0 extra burn).
     * **YELLOW** (`!primary_brand || !issue`) $\rightarrow$ Return `{ gate: 'YELLOW', missing_fields, suggested_brands: ['IndiGo', 'Amazon', 'Flipkart', 'LG'] }`.
     * **GREEN** $\rightarrow$ Query PostgreSQL `legal_playbooks` + `brand_nodal_officers` (using `aliases` / `pg_trgm`) and return full structured JSON + save row in `cases` table with a short `public_slug` (e.g., `hq-8492a1`).

### C. Quick Verification (curl / Postman)
Test with a sample payload:
```bash
curl -X POST http://localhost:4000/api/cases/analyze \
  -H "Content-Type: application/json" \
  -d '{"text": "Bhai meri IndiGo flight cancel ho gayi 8400 rupay ki, woh cash refund ki jagah voucher force kar rahe hain"}'
```
Confirm you receive HTTP `200` with `gate: "GREEN"`, `law_code: "DGCA_CAR"`, and IndiGo's Nodal Officer email from Postgres.

---

## 4. Next.js Day 1 UI Shell (8:35 PM – 8:55 PM)

Build a clean, dark-mode-friendly single-page UI in `web/src/app/page.tsx`:
* **Header:** `HaqDesk` + Tagline (*"Turn a 30s Hinglish rant into a legally cited Nodal Officer escalation. Zero bank logins."*)
* **Input Section:**
  * Basic Browser `MediaRecorder` Mic button (records audio blob and sends to `POST /api/cases/analyze`)
  * **"Type Instead"** textarea toggle
  * **1-Click Sample Button:** *"Try IndiGo ₹8,400 Forced Voucher"* (pre-fills and runs live API)
* **Output Section (`CasePreviewCard.tsx`):**
  * Displays Gate status (`GREEN` / `YELLOW` / `RED`)
  * Detected Brand + Verified Official DB Badge
  * Exact Indian Law Clause from Postgres (`DGCA_CAR`, etc.)
  * Official Grievance & Nodal Officer Email

---

## 5. GitHub Push & Day 1 Submissions (8:55 PM – 9:15 PM IST)

### Step 1: Push to Public GitHub
```bash
git add .
git commit -m "feat(day-1): init HaqDesk monorepo, Postgres schema + seed, Sarvam Dictate & Prism integration"
git push origin main
```
*(Locks in your **Day 1 Build Streak**!)*

### Step 2: Submit `Started` Milestone (5 pts)
1. Open the Sarvam Year-End Hackathon portal $\rightarrow$ **"Send update"**.
2. Enter the **exact same email** used during Luma registration.
3. Stage: **`Started`** | Repo: `https://github.com/<your-username>/haqdesk`.
4. Note: *"Day 1: Initialized HaqDesk (Track 05: Stop Procrastinating) monorepo (Next.js + NestJS + Postgres), wired Sarvam Dictate + Sarvam Prism for 44ms Indian consumer law classification, and seeded verified Indian legal playbooks."*

### Step 3: Post on X (Twitter) + Add to Hackathon Wall
* Post your Day 1 update tagging `@SarvamAI` `@SarvamForDevs` `#SarvamYearEndHackathon` with your GitHub repo link (and screenshot/teaser video).
* Copy the Tweet URL $\rightarrow$ submit it in **"Add a social post"** on the Hackathon Wall.