# Project Notes — KTU Academic Hub

This document records architectural decisions, PRD clarifications, hosting considerations, and stage-by-stage implementation notes.

---

## 1. Deployment Scope & Approved Product Principles

- **Decision (Hosting):** KTU Academic Hub is intended to be **publicly hosted (free-tier, Vercel preferred for frontend) and used by real students, teachers, and admins** — not just a local demo.
- **Permanent UI & Copy Rule (Owner Approved):** Keep every screen **strictly minimal, clean, and useful**. No marketing landing pages, no extra wording, no developer/technical jargon in the UI (`MySQL`, `bcrypt`, `API`, `Stage 1`), no persistent info banners, no KPI card clutter, and a single-line minimal footer.
- **Approved Workflow Overrides (Simplifying PRD v3.1):**
  - **Entry route (`/`):** Opens directly on **Sign in** (login-first, zero marketing page).
  - **"Class" terminology:** Refers to **Programme / Branch** in the UI while preserving the scalable `College → Programme → Semester → Subject → Module → Resource` relational hierarchy in MySQL.
  - **Direct Teacher publishing & Shared Subject Control:** Approved Teachers upload PDFs that go **live immediately** (no per-upload approval queue) and have full control **inside their assigned subjects** — adding/removing empty modules, uploading PDFs, and editing/deleting PDFs. Admins retain full override across all subjects plus exclusive control over Teacher approvals, subject assignments, and College/Class/Semester/Subject structure.
  - **Lightweight Admin (kept, 3 minimal tabs):** Admin exists strictly for **(1) approving/managing Teachers & subject assignments**, **(2) managing Classes, Semesters, Subjects, Modules & Types**, and **(3) managing/removing uploads if needed**.
- **PRD Impact:** Original [PRD.pdf](file:///Users/adithyakrishnansr/Documents/DBMS/PRD.pdf) stays untouched as the baseline document; these approved simplifications govern all stages going forward.
- **Git & GitHub Note:** Keep **local Git + GitHub** so free Vercel deploys, rollbacks, and `.gitignore` secret protection work cleanly.

---

## 2. Locked-In Architecture & Stack Defaults

| Layer | Choice | Why |
| :--- | :--- | :--- |
| **Frontend** | React + Vite + Tailwind CSS (**JavaScript**) | Fast builds, clean SPA structure, easy to explain alongside DBMS & Express, exact match for [DESIGN.MD](../DESIGN.MD) tokens |
| **Backend** | Node.js + Express (**JavaScript**) | Straightforward REST API, minimal boilerplate, clear route/controller/service separation |
| **Database** | **Supabase PostgreSQL** with `pg` (connection pool + parameterized SQL) | Full relational SQL (PK/FK, 3NF, joins, transactions, indexes) + easiest free-tier hosting (replaces MySQL per owner approval) |
| **Authentication** | `bcrypt` password hashing + **PostgreSQL-backed opaque session tokens** in `HttpOnly; Secure; SameSite=Lax` cookies | Immediate revocation on logout or Admin account suspension; clean DBMS entity (`sessions`) easy to explain in viva |
| **File Storage (Prod)** | **Supabase Storage** (private bucket) | Same free account as the database; PDFs streamed only after backend RBAC checks (local `backend/uploads/` fallback if env unset) |
| **Admin Provisioning** | One-time CLI script using environment variables or interactive input | Zero default passwords and zero public admin registration routes |
| **Git & GitHub** | Keep local Git + GitHub repository | Required for seamless Vercel free deploys, safe rollbacks, and `.gitignore` secret protection |

### Free-Tier Hosting Plan (Vercel Preferred)

- **Frontend → Vercel Hobby (Free):** Ideal for the React + Vite static build (HTTPS, global CDN, automatic deploys from GitHub).
- **Important Vercel Serverless Constraint:** Vercel Hobby serverless functions enforce a **4.5 MB request body limit**, and academic note/question-paper PDFs frequently exceed that. Therefore:
  1. **Recommended:** Host the **React frontend on Vercel (Free)** and the **Express API on a free Node web host** (e.g., Render Free — note idle spin-down cold starts) **plus** a **free-tier managed MySQL** instance and **free S3-compatible object storage** (e.g., Cloudflare R2, 10 GB free with zero egress fees).
  2. **Same-Origin Cookies Trick:** Configure a Vercel rewrite (`/api/:path*` → backend URL) so cookies behave as same-origin (`SameSite=Lax; Secure; HttpOnly`) reliably across Chrome, Safari, and iOS.
  3. **Alternative for large PDFs:** Issue short-lived presigned upload URLs from the backend after verifying role + assigned subject scope so PDFs never choke small API request limits.
- **Keep provider adapters simple** so hosting/DB/storage vendors can be finalized in Stage 5 without rewriting application logic.

---

## 3. Production Security & Reliability Baseline

When moving into Stages 3–5, the hosted deployment must include:

- **HTTPS everywhere** with `trust proxy` configured so `Secure` cookies work properly behind hosting reverse proxies.
- **Strict CORS** allowing only the deployed frontend origin (no wildcard `*` with credentials).
- **Security headers** (`helmet`) and **rate limiting** on login, registration, teacher-request, and upload endpoints.
- **PDF validation beyond filename/MIME:** check extension, file size cap, **and** PDF magic-byte header (`%PDF-`), storing files under generated UUIDs (no user-supplied paths, no path traversal).
- **Safe error responses:** no stack traces, SQL fragments, secrets, or internal paths sent to clients.
- **Zero mock data:** production and development contain only real owner-supplied academic data or records created through actual app workflows.
- **Health check endpoint:** `GET /api/health` for hosting readiness probes.

---

## 4. Open Items

1. **Install Node.js (LTS)** locally on the development Mac before running `npm` commands for Stage 1.
2. **Connect a GitHub repository** so Vercel can deploy directly from `main`.
3. Finalize specific free-tier **MySQL, Express host, and object storage** providers before Stage 5 (remembering free-tier terms/quotas should be re-checked at deploy time).
4. Supply genuine initial academic details (college, programme/regulation, semesters/subjects) and real PDFs only when ready to populate Stage 4.

---

## 5. Stage Log

- **Stage 0 (Completed):** Initialized local Git, `.gitignore`, `README.md`, and `docs/PROJECT_NOTES.md`. Architecture defaults and free-tier Vercel hosting strategy locked in.
- **Stage 1 (Completed — Simplified per owner review):** Streamlined the entire frontend to a minimal, login-first flow (`/` → Login directly, no marketing page, no developer jargon, no Stage 1 banners, single-line footer). Students filter by **Class → Semester → Subject → Module → Type (Notes / PYQ)**; Teachers publish **directly** (no per-upload approval queue). Verified clean `vite build`.
- **Stage 2 (Completed):** Owner approved the 11-table 3NF ER model (`docs/DATABASE_DESIGN.md`). Created `database/schema.sql` (MySQL 8.x, `InnoDB`, `utf8mb4`, composite `(module_id, subject_id)` FK, `CHECK` constraints, indexes, safe delete rules) and `database/seed.sql` containing only the 3 required system roles (`student`, `teacher`, `admin`). No fake data seeded.
- **Stage 3 (Completed):** Built `backend/` (Express + `mysql2/promise` parameterized SQL + `bcrypt` + SHA-256 MySQL-backed `HttpOnly` sessions + `helmet` + CORS + rate limits + `multer@2` with `%PDF-` magic-byte validation + UUID local storage adapter + transactions + `scripts/create-admin.js`). Added `docs/API_DOCUMENTATION.md`.
- **Stage 4 (Completed):** Connected frontend, backend, Supabase project **`DBMS`** (`ymreievdgfxitffrmnsq`, `ap-south-1`), and private Storage bucket `academic-pdfs`.
- **Stage 5 (Live in Production):** Deployed backend to **Render Free** (`https://ilahia-notes.onrender.com`) and frontend to **Vercel Free** (`https://ilahia-notes.vercel.app`, linked to `ckid627-web/ILAHIA-NOTES` `main`, `/api/*` rewrite proxying to Render). Verified HTTP 200 on `/`, `/resources`, and `/api/health` (`database: connected`), plus HTTP 401 auth guard on `/api/resources`. Remaining owner setup: set `FRONTEND_ORIGIN=https://ilahia-notes.vercel.app` on Render and run `npm run create-admin` once locally to create the first Admin login in the live database.
