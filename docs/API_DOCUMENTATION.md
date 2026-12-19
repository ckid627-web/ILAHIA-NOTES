# API Documentation — KTU Academic Hub

**Base URL:** `/api`  
**Auth:** PostgreSQL-backed opaque session token stored as SHA-256 hash inside `HttpOnly; SameSite=Lax` cookie (`Secure` in production).  
**All queries:** Parameterized SQL via `pg` (Supabase PostgreSQL). PDFs stored in a private Supabase Storage bucket.

---

## Health

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns API and database connectivity status |

---

## Authentication (`/api/auth`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public (rate-limited) | Creates **student** account (`active`) and starts session |
| `POST` | `/api/auth/teacher-request` | Public (rate-limited) | Creates **teacher** account (`pending` — requires Admin approval) |
| `POST` | `/api/auth/login` | Public (rate-limited) | Verifies bcrypt hash, checks active status, creates session cookie |
| `POST` | `/api/auth/logout` | Cookie | Revokes session row in MySQL and clears cookie |
| `GET` | `/api/auth/me` | Required | Returns authenticated user profile & role |

---

## Academic Structure (`/api/structure`)

All require authentication:

| Method | Path | Query Filters |
| :--- | :--- | :--- |
| `GET` | `/api/structure/colleges` | — |
| `GET` | `/api/structure/programmes` | `?collegeId=` |
| `GET` | `/api/structure/semesters` | `?programmeId=` |
| `GET` | `/api/structure/subjects` | `?semesterId=` |
| `GET` | `/api/structure/modules` | `?subjectId=` |
| `GET` | `/api/structure/categories` | — |

---

## Resources / Student Library (`/api/resources`)

All require authentication:

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/resources` | Search/filter active PDFs (`q`, `programmeId`, `semesterId`, `subjectId`, `moduleId`, `categoryId`, `academicYear`, `page`, `pageSize`) |
| `GET` | `/api/resources/:id` | Single resource metadata |
| `GET` | `/api/resources/:id/preview` | Streams PDF inline (`Content-Type: application/pdf`, `X-Content-Type-Options: nosniff`) |
| `GET` | `/api/resources/:id/download` | Streams PDF as attachment |

---

## Teacher Workspace (`/api/teacher`) — Shared Subject Control

Requires role `teacher` (scoped to assigned subjects) or `admin` (all subjects):

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/teacher/subjects` | Assigned subjects for teachers; all subjects for admins |
| `GET` | `/api/teacher/subjects/:subjectId/resources` | All PDFs inside an assigned subject |
| `POST` | `/api/teacher/subjects/:subjectId/modules` | Adds a module inside an assigned subject |
| `DELETE` | `/api/teacher/subjects/:subjectId/modules/:moduleId` | Deletes an empty module inside an assigned subject |
| `GET` | `/api/teacher/uploads` | Files uploaded by the logged-in user |
| `POST` | `/api/teacher/uploads` | `multipart/form-data` (`file`, `subjectId`, `moduleId?`, `categoryId`, `title`, `academicYear?`). Verifies subject access, `.pdf` ext, `%PDF-` magic bytes & size cap; stores UUID file in private Supabase Storage and publishes directly (`status = 'active'`) |
| `PATCH` | `/api/teacher/uploads/:id` | Updates title, module, type, or year of a PDF inside an assigned subject (or Admin) |
| `DELETE` | `/api/teacher/uploads/:id` | Deletes a PDF inside an assigned subject (or Admin) + removes stored file |

---

## Admin Console (`/api/admin`)

Requires role `admin`:

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/teachers` | Lists teacher accounts (pending first) |
| `PATCH` | `/api/admin/teachers/:id/status` | **Transactional:** approves (`active`) + optional `subjectIds[]`, or rejects/suspends/deactivates + immediately revokes all active sessions |
| `POST` | `/api/admin/assignments` | Assigns a teacher to a subject |
| `DELETE` | `/api/admin/assignments/:teacherId/:subjectId` | Removes a subject assignment |
| `POST` | `/api/admin/colleges` | Creates a college |
| `POST` | `/api/admin/programmes` | Creates a class/programme + regulation |
| `POST` | `/api/admin/semesters` | Creates a semester |
| `POST` | `/api/admin/subjects` | Creates a subject |
| `POST` | `/api/admin/modules` | Creates a module |
| `POST` | `/api/admin/categories` | Creates a resource category (Notes, PYQ, etc.) |
| `GET` | `/api/admin/resources` | Lists all uploaded PDFs |
| `DELETE` | `/api/admin/resources/:id` | Deletes a resource row + stored PDF |
