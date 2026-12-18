# Database Design — KTU Academic Hub

**Status:** Approved — implemented in [database/schema.sql](../database/schema.sql) and [database/seed.sql](../database/seed.sql)  
**DBMS:** Supabase PostgreSQL (`pg`, direct parameterized SQL — migrated from MySQL draft per owner approval)  
**Normalization Target:** Third Normal Form (3NF)  
**Data Policy:** Zero fake or dummy records. Only the 3 required system role names (`student`, `teacher`, `admin`) will be seeded after owner confirmation.

---

## 1. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    ROLES ||--o{ USERS : assigns
    USERS ||--o{ SESSIONS : holds
    USERS ||--o{ USERS : approves
    USERS ||--o{ TEACHER_SUBJECT_ASSIGNMENTS : "assigned as teacher"
    USERS ||--o{ TEACHER_SUBJECT_ASSIGNMENTS : "assigned by admin"
    USERS ||--o{ RESOURCES : uploads

    COLLEGES ||--o{ PROGRAMMES : offers
    PROGRAMMES ||--o{ SEMESTERS : contains
    SEMESTERS ||--o{ SUBJECTS : includes
    SUBJECTS ||--o{ MODULES : divides_into
    SUBJECTS ||--o{ TEACHER_SUBJECT_ASSIGNMENTS : scopes
    SUBJECTS ||--o{ RESOURCES : categorizes
    MODULES |o--o{ RESOURCES : "optionally groups"
    RESOURCE_CATEGORIES ||--o{ RESOURCES : classifies

    ROLES {
        tinyint_unsigned id PK
        varchar_30 name UK "student | teacher | admin"
    }

    USERS {
        bigint_unsigned id PK
        tinyint_unsigned role_id FK
        varchar_120 full_name
        varchar_255 email UK
        varchar_255 password_hash "bcrypt only"
        varchar_120 department "nullable"
        enum account_status "pending | active | rejected | suspended | deactivated"
        bigint_unsigned approved_by FK "nullable"
        datetime approved_at "nullable"
        datetime created_at
        datetime updated_at
    }

    SESSIONS {
        bigint_unsigned id PK
        bigint_unsigned user_id FK
        char_64 token_hash UK "SHA-256 hash of opaque token"
        datetime expires_at
        datetime created_at
    }

    COLLEGES {
        int_unsigned id PK
        varchar_30 code UK "nullable"
        varchar_160 name UK
        datetime created_at
    }

    PROGRAMMES {
        int_unsigned id PK
        int_unsigned college_id FK
        varchar_120 name "Branch / Class"
        varchar_40 regulation "Scheme / Regulation"
        datetime created_at
    }

    SEMESTERS {
        int_unsigned id PK
        int_unsigned programme_id FK
        tinyint_unsigned semester_number "CHECK 1..10"
        varchar_60 name
        datetime created_at
    }

    SUBJECTS {
        int_unsigned id PK
        int_unsigned semester_id FK
        varchar_30 code
        varchar_160 name
        datetime created_at
    }

    MODULES {
        int_unsigned id PK
        int_unsigned subject_id FK
        tinyint_unsigned module_number "CHECK >= 1"
        varchar_160 title
        datetime created_at
    }

    TEACHER_SUBJECT_ASSIGNMENTS {
        bigint_unsigned teacher_id PK_FK
        int_unsigned subject_id PK_FK
        bigint_unsigned assigned_by FK "nullable"
        datetime assigned_at
    }

    RESOURCE_CATEGORIES {
        int_unsigned id PK
        varchar_60 name UK "e.g. Notes, PYQ"
        datetime created_at
    }

    RESOURCES {
        bigint_unsigned id PK
        int_unsigned subject_id FK
        int_unsigned module_id FK "nullable"
        int_unsigned category_id FK
        bigint_unsigned uploaded_by FK
        varchar_180 title
        varchar_20 academic_year "nullable"
        varchar_255 original_filename
        varchar_255 storage_key UK "UUID key outside MySQL"
        varchar_100 mime_type
        bigint_unsigned file_size_bytes "CHECK > 0"
        enum status "active | archived"
        datetime created_at
        datetime updated_at
    }
```

---

## 2. Entities & Cardinalities (11 Clean Tables)

| Table | Purpose | Key Constraints |
| :--- | :--- | :--- |
| `roles` | Defines platform roles (`student`, `teacher`, `admin`). | PK `id`, UNIQUE `name` |
| `users` | Stores Student, Teacher, and Admin accounts with bcrypt hashes and status. | PK `id`, UNIQUE `email`, FK `role_id`, self-FK `approved_by` |
| `sessions` | Server-side auth sessions stored as SHA-256 token hashes (instant logout & suspension revocation). | PK `id`, UNIQUE `token_hash`, FK `user_id` (`ON DELETE CASCADE`) |
| `colleges` | Root institution entity (starts with 1 college; multi-college ready). | PK `id`, UNIQUE `name`, UNIQUE `code` |
| `programmes` | Branch / Class + Regulation under a College (labeled **Class** in UI). | PK `id`, FK `college_id`, UNIQUE `(college_id, name, regulation)` |
| `semesters` | Semesters belonging to a Programme. | PK `id`, FK `programme_id`, UNIQUE `(programme_id, semester_number)`, CHECK `1..10` |
| `subjects` | Subjects belonging to a Semester. | PK `id`, FK `semester_id`, UNIQUE `(semester_id, code)` |
| `modules` | Numbered Modules belonging to a Subject. | PK `id`, FK `subject_id`, UNIQUE `(subject_id, module_number)`, UNIQUE `(id, subject_id)` |
| `teacher_subject_assignments` | Resolves M:N relationship between Teachers and Subjects (defines upload scope). | Composite PK `(teacher_id, subject_id)`, FKs `teacher_id`, `subject_id`, `assigned_by` |
| `resource_categories` | Admin-managed resource types (Notes, PYQ, etc. — never hardcoded). | PK `id`, UNIQUE `name` |
| `resources` | PDF metadata + external `storage_key`. **Live immediately** when uploaded by an approved assigned Teacher (`status = 'active'`). | PK `id`, UNIQUE `storage_key`, composite FK `(module_id, subject_id)` → `modules(id, subject_id)`, CHECK `file_size_bytes > 0` |

### Key Cardinalities
- One `College` → many `Programmes` (`1:N`)
- One `Programme` → many `Semesters` (`1:N`)
- One `Semester` → many `Subjects` (`1:N`)
- One `Subject` → many `Modules` (`1:N`)
- Many `Teachers` ↔ many `Subjects` via `teacher_subject_assignments` (`M:N`)
- One `Subject` → many `Resources` (`1:N`); one `Module` → zero or many `Resources` (optional link)
- One `ResourceCategory` → many `Resources` (`1:N`)
- One `User` (Teacher) → many `Resources` (`1:N`)
- One `User` → many `Sessions` (`1:N`, e.g., laptop + phone)

---

## 3. Functional Dependencies & Normalization (1NF → 3NF)

### Key Functional Dependencies
- `roles`: `id → name`; `name → id`
- `users`: `id → {role_id, full_name, email, password_hash, department, account_status, approved_by, approved_at, created_at, updated_at}`; `email → id`
- `sessions`: `id → {user_id, token_hash, expires_at, created_at}`; `token_hash → id`
- `colleges`: `id → {code, name, created_at}`
- `programmes`: `id → {college_id, name, regulation, created_at}`
- `semesters`: `id → {programme_id, semester_number, name, created_at}`
- `subjects`: `id → {semester_id, code, name, created_at}`
- `modules`: `id → {subject_id, module_number, title, created_at}`
- `teacher_subject_assignments`: `(teacher_id, subject_id) → {assigned_by, assigned_at}`
- `resource_categories`: `id → {name, created_at}`
- `resources`: `id → {subject_id, module_id, category_id, uploaded_by, title, academic_year, original_filename, storage_key, mime_type, file_size_bytes, status, created_at, updated_at}`

### Why the Schema Is in 3NF
1. **1NF:** Every column holds a single atomic value (no comma-separated subject lists, no repeating module columns).
2. **2NF:** The only composite primary key is `teacher_subject_assignments(teacher_id, subject_id)`. Its non-key attributes (`assigned_by`, `assigned_at`) depend on the **entire** pair, not on `teacher_id` or `subject_id` alone.
3. **3NF (no transitive dependencies):**
   - `resources` stores `subject_id` (and optional `module_id`) — it deliberately does **not** repeat `semester_id`, `programme_id`, or `college_id`, because those are already determined by joining `subjects → semesters → programmes → colleges`.
   - `users` stores `role_id` instead of duplicating role metadata.
   - Changing a subject's name or a programme's regulation happens in **one row**, preventing update anomalies.

---

## 4. Referential Integrity & Viva Highlights

- **Composite FK mismatch prevention:** `modules` defines `UNIQUE (id, subject_id)` and `resources` references `(module_id, subject_id)`. MySQL physically blocks linking a resource to a module from a different subject, while still allowing `module_id = NULL`.
- **Safe deletion rules:**
  - `sessions.user_id`: `ON DELETE CASCADE` (deleting a user clears their sessions automatically).
  - Academic hierarchy & `resources`: `ON DELETE RESTRICT` so an Admin cannot accidentally wipe a semester or subject that still contains uploaded PDFs.
  - `users.approved_by` & `teacher_subject_assignments.assigned_by`: `ON DELETE SET NULL` (preserves records if an admin account changes).
- **No binary PDFs inside MySQL:** Storing large PDFs in object storage keeps database backups fast and queries lightweight; MySQL stores only metadata and the UUID `storage_key`.
- **Planned Indexes:**
  - `resources(status, subject_id, category_id, created_at)` — speeds up the main Student library filter query.
  - `resources(uploaded_by, created_at)` — speeds up Teacher "My Uploads".
  - `subjects(semester_id)` and `semesters(programme_id)` — fast cascading dropdown queries.
  - `sessions(expires_at)` — efficient expired-session cleanup.
  - `users(role_id, account_status)` — fast Admin pending-teacher lookup.
- **Planned Transactions (Stage 3):**
  1. **Approve Teacher + assign initial subjects** (atomic — both succeed or both roll back).
  2. **Suspend/Deactivate Teacher + delete active sessions** (locks account out immediately in one transaction).
  3. **Delete Resource metadata** safely alongside external storage removal handling.

---

## 5. Review Needed Before Writing `database/schema.sql`

Please confirm:
1. Are these **11 tables** approved (keeping `resources.status` simple: `active` / `archived`, direct Teacher publishing)?
2. Okay to seed **only the 3 system roles** (`student`, `teacher`, `admin`) in `database/seed.sql`? *(Zero fake users, colleges, subjects, or PDFs.)*
