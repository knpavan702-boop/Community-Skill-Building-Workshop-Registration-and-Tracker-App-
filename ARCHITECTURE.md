# CivicCraft Commons — System Architecture

## 1. High-Level Overview

**CivicCraft Commons** is a full-stack web application for managing community skill-building workshops (Tailoring, Computer Usage, First Aid, Communication Skills, Entrepreneurship, and related programs), participant registrations, trainer rosters, session attendance tracking, and CSV/PDF participation reports.

```text
+-------------------------------------------------------------------------+
|                        Browser Client (React SPA)                       |
|  - PublicPortal (Catalog, First-Run Admin Claim, Sign In, Sign Up)      |
|  - Role Workspaces: Admin | Workshop Trainer | Participant              |
|  - Recharts Analytics + Client-Side CSV / PDF Report Generation         |
|  - In-Memory JWT Bearer Token (React State)                             |
+------------------------------------+------------------------------------+
                                     | HTTPS / REST JSON (Authorization: Bearer)
                                     v
+-------------------------------------------------------------------------+
|                   Node.js + Express Server (server.ts)                  |
|  - Vite Middleware (Dev) / Static dist/ Serving (Prod) on Port 3000     |
|  - server/auth.ts: scrypt Password Hashing, JWT Verification, RBAC      |
|  - server/routes.ts: Input Validation, Transactional Enrollment & Logs  |
+------------------------------------+------------------------------------+
                                     | Prepared SQLite Statements
                                     v
+-------------------------------------------------------------------------+
|                SQLite Database (data/civiccraft.db)                     |
|  - Built-in node:sqlite (DatabaseSync) with WAL mode & Foreign Keys     |
|  - Tables: users, trainers, participants, workshops, registrations,     |
|            attendance                                                   |
+-------------------------------------------------------------------------+
```

---

## 2. Technology Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Recharts (dashboard charts), jsPDF & jspdf-autotable (PDF report export).
- **Backend:** Node.js (v22+), Express.js, TypeScript (`tsx` in development), JSON Web Tokens (`jsonwebtoken`), Node `crypto` (`scrypt` + `timingSafeEqual`).
- **Database:** Embedded relational SQLite via Node's native `node:sqlite` (`DatabaseSync`), persisted to `data/civiccraft.db`.
- **Build & Tooling:** Vite 8 (`@vitejs/plugin-react`, `@tailwindcss/vite`).

---

## 3. Folder Structure

```text
├── .env.example                    # Environment variable template (GEMINI_API_KEY, APP_URL, ADMIN_PASSCODE)
├── index.html                      # HTML entry point & Google Fonts (Plus Jakarta Sans, DM Sans, JetBrains Mono)
├── metadata.json                   # Application metadata
├── package.json                    # Scripts (dev, start, build, lint) & dependencies
├── server.ts                       # Express + Vite server entry point (port 3000)
├── server/
│   ├── auth.ts                     # Password hashing (scrypt), JWT sign/verify, RBAC middleware
│   ├── db.ts                       # SQLite schema initialization, indexes, and demo seed data
│   └── routes.ts                   # REST API endpoints (/api/auth, /api/workshops, /api/attendance, etc.)
├── data/
│   └── civiccraft.db               # Persistent SQLite database file (created at runtime)
└── src/
    ├── App.tsx                     # Root SPA shell, in-memory auth state, role-based navigation
    ├── index.css                   # Tailwind CSS v4 import & base typography rules
    ├── main.tsx                    # React DOM entry point
    ├── types.ts                    # Shared TypeScript domain interfaces
    ├── lib/
    │   ├── api.ts                  # Typed fetch wrapper attaching Bearer token
    │   └── exports.ts              # RFC-4180 CSV & multi-table PDF report exporters
    ├── assets/images/              # Editorial workshop category imagery
    └── components/
        ├── AttendanceView.tsx      # Admin/Trainer session attendance marking & Participant history
        ├── DashboardOverview.tsx   # Role-scoped KPIs and Recharts analytics
        ├── ParticipantsView.tsx    # Search/filter participant directory, enrollment & history modal
        ├── ProfileView.tsx         # Self-service profile editor
        ├── PublicPortal.tsx        # Public workshop catalog + Auth / First-Run Admin setup
        ├── ReportsView.tsx         # Workshop-wise attendance reports & CSV/PDF triggers
        ├── ToastStack.tsx          # Real-time notification stack
        ├── TrainersView.tsx        # Admin trainer directory & account creation
        ├── WorkshopImage.tsx       # Resilient image loader with fallback UI
        └── WorkshopsView.tsx       # Workshop CRUD, enrollment actions, and roster modal
```

---

## 4. Database Schema & Relationships

Foreign keys (`PRAGMA foreign_keys = ON`) and Write-Ahead Logging (`PRAGMA journal_mode = WAL`) are enabled at startup.

### Entity Relationship Diagram

```text
users (1) -------- (0..1) trainers (1) -------- (0..*) workshops
  |                                                    |
  | (0..1)                                             | (1)
  v                                                    v
participants (1) -------- (0..*) registrations (*..1) workshops
  |                                                    |
  | (1)                                                | (1)
  v                                                    v
attendance (*..1) -------------------------------------+
```

### Tables (`server/db.ts`)

1. **`users`**
   - `id` (PK), `name`, `email` (UNIQUE), `password_hash` (`salt:scrypt_hex`), `role` (`'admin' | 'trainer' | 'participant'`), `created_at`
2. **`trainers`**
   - `id` (PK), `user_id` (FK -> `users.id` ON DELETE CASCADE, UNIQUE), `specialty`, `bio`, `phone`, `created_at`
3. **`participants`**
   - `id` (PK), `user_id` (FK -> `users.id` ON DELETE CASCADE, UNIQUE), `phone`, `neighborhood`, `skill_interest`, `emergency_contact`, `created_at`
4. **`workshops`**
   - `id` (PK), `title`, `category` (`Tailoring`, `Computer Usage`, `First Aid`, `Communication Skills`, `Entrepreneurship`, `Other`), `description`, `trainer_id` (FK -> `trainers.id` ON DELETE SET NULL), `location`, `schedule_date`, `start_time`, `end_time`, `total_sessions`, `capacity` (> 0), `status` (`Active`, `Upcoming`, `Completed`, `Cancelled`), `image_url`, `created_at`
5. **`registrations`**
   - `id` (PK), `workshop_id` (FK -> `workshops.id` ON DELETE CASCADE), `participant_id` (FK -> `participants.id` ON DELETE CASCADE), `status` (`Confirmed` | `Cancelled`), `registered_at`
   - Constraint: `UNIQUE(workshop_id, participant_id)` prevents duplicate enrollments.
6. **`attendance`**
   - `id` (PK), `workshop_id` (FK -> `workshops.id` ON DELETE CASCADE), `participant_id` (FK -> `participants.id` ON DELETE CASCADE), `session_date`, `status` (`Present` | `Absent` | `Late`), `notes`, `marked_by` (FK -> `users.id` ON DELETE SET NULL), `marked_at`
   - Constraint: `UNIQUE(workshop_id, participant_id, session_date)` enables idempotent session updates.

---

## 5. Authentication & Security Model

- **First-Run Admin Bootstrap:** If `process.env.ADMIN_PASSCODE` is unset and no admin password hash exists in `users`, `POST /api/auth/bootstrap-admin` allows claiming the initial Admin account once (and optionally initializes sample Trainer/Participant demo logins with that chosen password). If `ADMIN_PASSCODE` is configured in the environment, it overrides any claimed admin hash.
- **Password Hashing:** All user passwords are salted (16 random bytes) and hashed server-side using `crypto.scryptSync`, verified with `crypto.timingSafeEqual`.
- **Stateless JWT Bearer Auth:** `POST /api/auth/login` and `POST /api/auth/register` return a signed 12-hour JWT (`HS256`). Signing keys read `process.env.JWT_SECRET` with an in-memory `crypto.randomBytes(32)` fallback.
- **Client Token Storage:** The JWT is held exclusively in React component state (`App.tsx`) rather than `localStorage` or `sessionStorage`, and sent via `Authorization: Bearer <token>`.
- **Role-Based Access Control (RBAC):**
  - **Admin:** Full access to workshops CRUD, trainers, participants, enrollments, attendance, and reports.
  - **Trainer:** Scoped strictly to workshops assigned to `req.user.trainerId` (roster viewing, attendance marking, participant lists, and reports).
  - **Participant:** Self-registration, browsing workshops, self-enrollment (participant ID always derived from `req.user.participantId`), viewing personal attendance history, and updating own profile.

---

## 6. REST API Endpoints (`server/routes.ts`)

| Domain | Method & Path | Auth / Role | Purpose |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public | Server liveness check |
| **Auth** | `GET /api/auth/status` | Public | Returns admin claim status & demo email availability |
| **Auth** | `POST /api/auth/bootstrap-admin` | Public (One-Time) | Claims initial Admin account when unclaimed |
| **Auth** | `POST /api/auth/login` | Public | Verifies credentials and issues JWT |
| **Auth** | `POST /api/auth/register` | Public | Self-registers a new Participant account |
| **Auth** | `GET /api/auth/me` | Authenticated | Returns current user and role profile |
| **Auth** | `PUT /api/auth/profile` | Authenticated | Updates current user's profile fields |
| **Dashboard** | `GET /api/dashboard/stats` | Authenticated | Returns role-scoped KPIs, charts, and recent activity |
| **Workshops** | `GET /api/workshops` | Public / Optional JWT | Lists workshops with live seat counts and enrollment flags |
| **Workshops** | `GET /api/workshops/:id` | Authenticated | Returns workshop detail and enrolled roster (Admin/Trainer) |
| **Workshops** | `POST /api/workshops` | Admin | Creates a new workshop |
| **Workshops** | `PUT /api/workshops/:id` | Admin | Updates workshop details (blocks capacity below enrolled count) |
| **Workshops** | `DELETE /api/workshops/:id` | Admin | Deletes a workshop and cascades related records |
| **Trainers** | `GET /api/trainers` | Authenticated | Lists trainers with assigned workshop counts |
| **Trainers** | `POST /api/trainers` | Admin | Creates a new trainer account and profile |
| **Trainers** | `DELETE /api/trainers/:id` | Admin | Removes a trainer account |
| **Participants** | `GET /api/participants` | Admin, Trainer | Search/filter participants with computed attendance rates |
| **Participants** | `POST /api/participants` | Admin | Registers a new participant (with optional login password) |
| **Participants** | `GET /api/participants/:id/history` | Authenticated (Scoped) | Returns enrollments and session-by-session attendance history |
| **Participants** | `DELETE /api/participants/:id` | Admin | Removes a participant account |
| **Registrations** | `GET /api/registrations` | Authenticated (Scoped) | Lists confirmed enrollments |
| **Registrations** | `POST /api/registrations` | Admin, Participant | Transactionally enrolls participant (blocks duplicates & full workshops) |
| **Registrations** | `DELETE /api/registrations/:id` | Admin, Participant (Own) | Cancels an enrollment |
| **Attendance** | `GET /api/attendance` | Authenticated (Scoped) | Lists attendance records |
| **Attendance** | `GET /api/attendance/roster` | Admin, Trainer (Assigned) | Returns enrolled roster for a workshop and date |
| **Attendance** | `POST /api/attendance/mark` | Admin, Trainer (Assigned) | Upserts Present/Late/Absent records for registered participants |
| **Reports** | `GET /api/reports/workshops` | Admin, Trainer (Scoped) | Aggregates workshop-wise and per-participant attendance metrics |

---

## 7. Core Business Rules Enforced on the Server

1. **Duplicate Prevention:** `POST /api/registrations` checks for an existing `Confirmed` registration inside a `BEGIN IMMEDIATE` transaction and enforces `UNIQUE(workshop_id, participant_id)` at the database layer.
2. **Capacity Guardrails:** Enrollment fails with `409 Conflict` when `confirmedCount >= workshop.capacity`, or `400 Bad Request` if the workshop is `Completed` or `Cancelled`. Updating a workshop rejects lowering `capacity` below the current confirmed enrollment count.
3. **Registered-Only Attendance:** `POST /api/attendance/mark` verifies that every submitted `participantId` holds an active `Confirmed` registration in that workshop before upserting attendance.
4. **Automatic Attendance Percentage:** Computed consistently across dashboard, participant directory, roster, and report endpoints as:
   $$\text{Attendance Rate} = \text{round}\left(\frac{\text{Present} + \text{Late}}{\text{Total Marked Sessions}} \times 100\right)$$

---

## 8. Execution & Deployment

- **Development:** `npm run dev` starts `tsx server.ts`, initializing the SQLite database (`data/civiccraft.db`), seeding sample workshops/participants/attendance on first boot, mounting `/api/*`, and attaching Vite dev middleware on port `3000`.
- **Production Build:** `npm run build` bundles the React client into `dist/` (and copies `src/assets` into `dist/src/assets`).
- **Production Run:** `NODE_ENV=production npm start` launches `node server.ts` serving both the REST API and static `dist/` bundle on `process.env.PORT || 3000`.
