# KTU Academic Hub

A clean, role-based academic notes and previous-year question paper repository built for KTU-affiliated programmes — starting with one college and CSE, and modeled to expand across branches, regulations, and colleges.

## Source-of-Truth Documents

- [PRD.pdf](./PRD.pdf) — Product Requirements Document (Final PRD v3.1)
- [DESIGN.MD](./DESIGN.MD) — Visual language, tokens, component specs, and accessibility rules
- [docs/PROJECT_NOTES.md](./docs/PROJECT_NOTES.md) — Production hosting decisions, architecture notes, and stage log

## Technology Stack

- **Frontend:** React + Vite + Tailwind CSS
- **Backend:** Node.js + Express
- **Database:** Supabase PostgreSQL (`pg` with parameterized direct SQL)
- **Auth:** `bcrypt` password hashing + server-verified secure cookies/sessions
- **File Storage:** PDFs stored in a **private Supabase Storage bucket** (local excluded folder fallback in dev)

## Project Structure (grows stage-by-stage)

```text
DBMS/
├── PRD.pdf
├── DESIGN.MD
├── README.md
├── .gitignore
├── docs/
│   └── PROJECT_NOTES.md
├── frontend/          # Stage 1
├── database/          # Stage 2 (schema.sql, ER diagram)
└── backend/           # Stage 3 (Express API + auth + PDF handling)
```

## Build Order & Status

- [x] **Requirements & Design System** — PRD v3.1 reviewed, `DESIGN.MD` finalized & contrast-audited
- [x] **Stage 0 — Project Setup** — `.gitignore`, starter docs, local Git initialized, architecture & free-tier Vercel plan locked in
- [x] **Stage 1 — Frontend First** — Minimal, login-first UI in `frontend/` following `DESIGN.MD` (no clutter, zero mock data), production build verified
- [x] **Stage 2 — Database Design & Schema** — Approved 11-table 3NF ER model, PostgreSQL `database/schema.sql`, and system-role-only `database/seed.sql`
- [x] **Stage 3 — Backend** — Express API (`backend/`) with `pg` + Supabase private PDF Storage, bcrypt + SHA-256 sessions, RBAC, direct uploads, transactions, Admin CLI, and API docs
- [ ] **Stage 4 — Integration & Testing** *(next)* — Connect Supabase project credentials, run schema/seed, create Admin, and test live end-to-end
- [ ] **Stage 5 — Deployment & Documentation** — Production hosting config, env docs, API & DB documentation

## Data Policy

No mock, dummy, or fabricated academic records are seeded or displayed. Screens without real owner-supplied content render polished empty states.
