# Standalone Frontend & Backend Folders Plan

Create independently runnable backend and frontend project folders for **CivicCraft Commons** so each tier can be inspected, installed, run, and deployed separately, while keeping the live integrated application and existing code documentation files intact.

## User Review & Critical Decisions

> [!IMPORTANT]
> The following structure and configuration choices were confirmed and will govern implementation:

- **Confirmed Structure**: Keep the live integrated application running on port 3000 while adding standalone, independently runnable backend and frontend folders alongside it.
- **Confirmed Packaging**: Include dedicated `package.json`, environment templates, build configuration, and step-by-step README runbooks inside each folder so both can be executed or deployed independently.
- **Confirmed Documentation**: Preserve `BACKEND_CODE.md`, `FRONTEND_CODE.md`, and `ARCHITECTURE.md` in the workspace root alongside the new folders.

## 1. Overview & Core Concept

- **What It Delivers**: Two self-contained, portable project directories—one for the Node.js + Express + SQLite REST API server and one for the React + Vite + Tailwind CSS client—mirrored from the working application.
- **Target Audience**: Students, evaluators, and developers presenting or deploying the frontend and backend as decoupled services (for example, static frontend hosting paired with a Node.js API server).
- **Key Value**: Eliminates manual extraction from monolithic documentation by providing ready-to-run folders with independent dependency manifests, TypeScript configs, CORS/proxy wiring, and clear local/production instructions.

## 2. User Experience & Visual Design

- **Live Preview Continuity**: The integrated application served on port 3000 remains unchanged—preserving its existing Plus Jakarta Sans / DM Sans / JetBrains Mono typography, slate-and-cobalt visual palette, role-aware dashboards, Recharts analytics, attendance marking roster, and CSV/PDF report exports.
- **Standalone Frontend Flow**: When run independently via Vite on its dev server (port 5173), API requests seamlessly proxy to the standalone backend (port 4000 or configurable base URL) with zero code changes needed in UI components.
- **Developer Ergonomics**: Each folder provides concise onboarding documentation covering environment variables, first-run administrator setup, and production build commands.

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Separate Standalone Folders Alongside Root App**
  - *Chosen Approach*: Keep the root server and client intact for the live preview, and generate clean standalone backend and frontend folders at the workspace root.
  - *Why*: Moving the active app out of the root would break the running preview container's entrypoint and build configuration. Keeping both gives you a working live demo plus clean decoupled folders ready to zip or push to separate repositories.
  - *Alternatives Considered*: Refactoring the root project into a monorepo workspace, which adds unnecessary tooling complexity for college/hackathon demonstrations.
- **Decision 2: Configurable Origin & Vite API Proxy**
  - *Chosen Approach*: Configure the standalone frontend dev server with a `/api` proxy and optional `VITE_API_BASE_URL` support, and configure the standalone backend with an explicit `CORS_ORIGIN` allowlist (defaulting to the local Vite origin rather than wildcard `*`).
  - *Why*: Authenticated endpoints using `Authorization: Bearer` headers require explicit origin configuration rather than permissive wildcard CORS, while the dev proxy keeps local setup effortless.
- **Decision 3: Independent Dependency Scopes**
  - *Chosen Approach*: Give the backend folder only server runtime packages (`express`, `jsonwebtoken`, `dotenv`, `tsx`, `typescript`) and give the frontend folder only UI packages (`react`, `react-dom`, `recharts`, `jspdf`, `jspdf-autotable`, `lucide-react`, `vite`, `tailwindcss`).
  - *Why*: Reduces install footprint and cleanly separates server and client concerns for independent deployment.

## 4. Technical Architecture & Data Strategy

### Decoupled Runtime Architecture

```text
┌────────────────────────────────────────────────────────────────────┐
│  Standalone Frontend Folder (React 19 + Vite + Tailwind CSS v4)    │
│  ┌──────────────────────┐    ┌──────────────────────────────────┐  │
│  │  Role Portals & UI   │───▶│  API Client (Bearer Token Auth)  │  │
│  │  (Admin/Trainer/User)│    │  Dev Proxy /api ─▶ Backend URL   │  │
│  └──────────────────────┘    └─────────────────┬────────────────┘  │
└────────────────────────────────────────────────┼───────────────────┘
                                                 │ HTTP / REST JSON
                                                 ▼
┌────────────────────────────────────────────────────────────────────┐
│  Standalone Backend Folder (Node.js 22+ + Express + node:sqlite)   │
│  ┌──────────────────────┐    ┌──────────────────────────────────┐  │
│  │  CORS + JSON Parser  │───▶│  Auth Middleware (scrypt + JWT)  │  │
│  └──────────────────────┘    └─────────────────┬────────────────┘  │
│                                                ▼                   │
│  ┌──────────────────────┐    ┌──────────────────────────────────┐  │
│  │  REST API Handlers   │───▶│  SQLite Store (WAL + ForeignKeys)│  │
│  └──────────────────────┘    └──────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────┘
```

### Data & State Continuity

- **Database Schema**: Both the live app and the standalone backend share the identical 6-table relational model (`users`, `trainers`, `participants`, `workshops`, `registrations`, `attendance`) with automatic first-boot seeding and transactional capacity/duplicate checks.
- **Asset Continuity**: All generated workshop category images are copied into the standalone frontend asset directory so workshop cards render identically when the frontend runs on its own.
- **Verification Scope**: After generating both standalone folders, verify TypeScript type-checking in each folder as well as confirming the root live application continues to compile and lint cleanly.
