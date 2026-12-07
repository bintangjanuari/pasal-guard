# PasalGuard

AI-powered Contract & SPK Reviewer (Legal-Tech SaaS) built for Indonesian agencies, software houses, UMKM, and freelancers. Evaluates contracts (`PDF` digital/scanned and `DOCX`) from your bargaining position (`VENDOR | CLIENT | PARTNER`), scores contract health (`0–100`), highlights risky clauses, generates Moderate/Strict redline rewrites, and compares contract versions (`v1` vs `v2`).

> **Disclaimer:** PasalGuard is an automated pre-review assistant for commercial risk analysis and does not replace a licensed Indonesian advocate (*Advokat*).

---

## Architecture

PasalGuard uses a **3-part monorepo** separating the Next.js web app, NestJS core API, and stateless Python AI/document worker:

```text
pasal-guard/
├── apps/
│   ├── web/         # Next.js 15 (App Router, TypeScript, Tailwind CSS)
│   ├── api/         # NestJS 11 API + Prisma + BullMQ + S3 presigner + PDF/DOCX export
│   └── ai-worker/   # Python FastAPI + PyMuPDF + python-docx + Gemini / OpenAI
├── pnpm-workspace.yaml
└── pnpm-lock.yaml
```

### Request & Processing Flow
1. **Direct Presigned Upload:** Frontend requests `POST /api/contracts/upload-url` and uploads `.pdf`/`.docx` (≤ 15 MB) directly to private S3-compatible object storage (Supabase Storage / R2 / S3).
2. **Async Queueing & Safe Credit Accounting:** `POST /api/contracts` verifies `creditBalance - inFlightJobs >= 1` and queues a BullMQ job on Redis without charging up front. Credits (`-1`) are deducted **only** inside the database transaction when analysis finishes with `DONE`.
3. **Extraction & Structured AI Analysis:** NestJS `AnalysisProcessor` sends a short-lived signed download URL to `apps/ai-worker` (`POST /analyze`, authenticated via `X-Worker-Secret`). Python extracts digital PDF/DOCX text (falling back to multimodal vision pages for scanned PDFs) and runs structured JSON output analysis tailored to Indonesian commercial practice (KUHPerdata).
4. **Review, Diff & Export:** Frontend polls status (`PENDING` → `PROCESSING` → `DONE`), displays split-screen clause highlights + 1-click Moderate/Strict rewriter, compares revisions via `diff-match-patch`, and exports PDF or DOCX reports.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend (`apps/web`)** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v3, `lucide-react` |
| **Core API (`apps/api`)** | NestJS 11, TypeScript, Zod validation, `crypto.scrypt` + JWT auth |
| **Database & ORM** | PostgreSQL (Supabase) + Prisma ORM (`DATABASE_URL` pooler + `DIRECT_URL`) |
| **Queue & Cache** | Redis (Upstash TLS `rediss://`) + BullMQ |
| **Object Storage** | Supabase Storage (S3 protocol with `forcePathStyle: true`) / Cloudflare R2 / AWS S3 |
| **AI Worker (`apps/ai-worker`)** | Python 3.13, FastAPI, Uvicorn, `PyMuPDF`, `python-docx`, `google-genai` (with automatic Flash fallback on `404/429/503/504`), `openai` |
| **Diff & Export** | `diff-match-patch`, `pdfkit`, `docx` |
| **Payments** | Midtrans Snap & Xendit Invoice (signature/token-verified idempotent webhooks) |

---

## Database Schema (`apps/api/prisma/schema.prisma`)

- `users`, `workspaces`, `workspace_members` (`OWNER | ADMIN | MEMBER`)
- `credit_transactions` (`TOPUP | MONTHLY_GRANT | ANALYSIS_USAGE | REFUND`)
- `payment_orders` (`MIDTRANS | XENDIT`, idempotent settlement via `external_order_id`)
- `contracts` (`VENDOR | CLIENT | PARTNER`, `DRAFT | IN_REVIEW | COMPLETED`)
- `contract_versions` (`v1`, `v2`, ..., `extracted_raw_text`, `processing_status`)
- `analysis_reports` (`overall_risk_score`, `executive_summary`, `missing_clauses`, `negotiation_draft`)
- `clause_findings` (`PAYMENT | IP_RIGHTS | TERMINATION | LIABILITY | CONFIDENTIALITY | OTHER`)

> When hosting on Supabase Postgres, run `apps/api/prisma/supabase-lockdown.sql` after pushing the schema to enable RLS on all `public` tables and revoke `anon`/`authenticated` Data API access.

---

## Local Setup

### Prerequisites
- Node.js 22+ & `pnpm` 12+
- Python 3.13+
- PostgreSQL (e.g., Supabase), Redis (e.g., Upstash), S3-compatible bucket (e.g., Supabase Storage), and a Gemini or OpenAI API key.

### 1. Install Dependencies
```powershell
pnpm install
cd apps/ai-worker
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
```

### 2. Configure Environment Variables
Copy the example files and fill in your credentials:
- `apps/api/.env.example` → `apps/api/.env`
- `apps/ai-worker/.env.example` → `apps/ai-worker/.env` *(set `AI_WORKER_SECRET` identically in both files)*
- `apps/web/.env.example` → `apps/web/.env.local` *(optional; defaults to `http://localhost:4000/api`)*

### 3. Push Database Schema
```powershell
pnpm --filter @pasal-guard/api db:generate
pnpm --filter @pasal-guard/api db:push
```

### 4. Run All Services (3 Terminals)
```powershell
# Terminal 1: Python AI Worker (http://127.0.0.1:8000)
cd apps/ai-worker; .\.venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# Terminal 2: NestJS API (http://localhost:4000/api)
pnpm --filter @pasal-guard/api dev

# Terminal 3: Next.js Frontend (http://localhost:3000)
pnpm --filter @pasal-guard/web dev
```

---

## Verification & Tests

```powershell
# NestJS API: typecheck, build, and Vitest unit tests
pnpm --filter @pasal-guard/api typecheck
pnpm --filter @pasal-guard/api build
pnpm --filter @pasal-guard/api test

# Python AI Worker: pytest suite
cd apps/ai-worker; .\.venv\Scripts\python -m pytest -v

# Next.js Frontend: typecheck and production build
pnpm --filter @pasal-guard/web typecheck
pnpm --filter @pasal-guard/web build
```
