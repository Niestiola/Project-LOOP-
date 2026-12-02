# Project LOOP — AI Customer-Feedback Intelligence Platform

> **“LOOP turns scattered customer feedback into a ranked, evidence-backed list of what to do next.”**

LOOP is a multi-tenant Voice-of-Customer (VoC) & customer-feedback intelligence platform built to ingest omnichannel customer signals (Zendesk tickets, Gong call transcripts, Delighted NPS surveys, and App Store reviews), classify and cluster them with AI, detect emerging theme anomalies, answer plain-English questions grounded strictly in real customer verbatims, and generate executive VoC leadership digests.

---

## Demo Credentials Checklist (Multi-Tenant & RBAC)

Use the built-in **Workspaces & RBAC Sessions** switcher (top-left workspace selector or bottom-left profile card) or log in with any of the seeded accounts below to verify role enforcement (`ADMIN`, `ANALYST`, `VIEWER`) and strict tenant isolation:

| Role | Workspace (Tenant) | Name | Email | Demo Password | Permissions |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ADMIN** | **Acme Corp** (`ws_acme`) | Elena Vance | `elena@acmecorp.io` | `loop-demo-2026` | Full access: manage members/roles, connectors, thresholds, ingest, triage, AI reports |
| **ANALYST** | **Acme Corp** (`ws_acme`) | Liam Chen | `liam@acmecorp.io` | `loop-demo-2026` | Operational access: single/CSV ingest, channel sync, inline status triage, AI reclassify & reports |
| **VIEWER** | **Acme Corp** (`ws_acme`) | Maya Patel | `maya@acmecorp.io` | `loop-demo-2026` | Read-only stakeholder: browse dashboard, inbox, trends, and run Ask LOOP queries (writes return `403`) |
| **ADMIN** | **Finova Global** (`ws_finova`) | Henrik Lindqvist | `henrik@finova.io` | `loop-demo-2026` | Isolated tenant admin: sees only Finova Global signals, themes, and reports |

---

## Core & AI Feature Checklist (Section 08)

### Core Features (`C1` – `C5`)
- **C1 · Authentication & Multi-Tenant Workspaces**: Create new isolated workspaces (creator becomes `ADMIN`), log in with email/password or 1-click demo session switching, persist session across page refreshes, and enforce strict server-side `workspaceId` scoping on every API query.
- **C2 · Role-Based Access Control (RBAC)**: Three distinct roles (`ADMIN`, `ANALYST`, `VIEWER`) enforced server-side via middleware (`403 Forbidden` on unauthorized mutations). Admins can invite new teammates and update member roles in **Settings**.
- **C3 · Omnichannel Feedback Ingestion**:
  - Single-entry modal with validation and automatic AI classification.
  - CSV bulk upload with row parser, imported/failed counter, and sample CSV loader.
  - Simulated channel sync connectors (Zendesk, Delighted NPS, Gong Calls, App Store).
- **C4 · Feedback Inbox & Triage Workflow**:
  - Server-side search, filtering by **Channel**, **Sentiment**, **Theme Cluster**, **Status**, **Date Range (`7D` / `30D` / `90D`)**, and **Saved Segment Views**.
  - Inline status workflow (`NEW` → `REVIEWED` → `ACTIONED`) and slide-over **LOOP AI Diagnostics** drawer.
- **C5 · Analytics Dashboard**:
  - Urgent Anomaly Spike alert banner with 1-click cluster inspection.
  - 3-stat KPI strip (`Total Ingested Signals`, `% Negative Sentiment`, `New This Week`).
  - Interactive 8-week **Feedback Volume & Ingestion Velocity** area chart, **Semantic Sentiment Shift** bar, **Top Customer Themes** ranking, and paginated **Latest Verbatims** feed.

### AI Intelligence Features (`AI1` – `AI4`)
- **AI1 · Structured Auto-Classification & Re-Classification**: Server-side Gemini structured JSON classification (`sentiment`, `sentimentScore`, `themeId`, `themeName`, `featureArea`, `confidence`, `rationale`, `highlightPhrase`, and `entities`) on ingestion and on-demand via **Re-classify with AI**.
- **AI2 · Theme Clustering & Volume Trajectory**: Multi-series 8-week trend sparklines with interactive series toggles, week-over-week spike detection (`+48% SPIKE`), severity/volume/velocity sorting, and drill-down **Theme Verbatims Drawer** with batch triage.
- **AI3 · Ask LOOP (Retrieval-Grounded Q&A)**: Retrieves top-matching workspace feedback verbatims first, then synthesizes a grounded answer with inline ticket citations (`#FB-8942`) and clickable source cards.
- **AI4 · Voice-of-Customer (VoC) Report Generator**: Pre-computes period statistics and representative quotes in code, generates an executive narrative and P0/P1/P2 action plan via Gemini, saves reports to the workspace, and supports **Export Markdown** and **Print / PDF**.

---

## System Architecture & Tech Stack

- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 (Stitch Design System: `Plus Jakarta Sans`, `DM Sans`, `JetBrains Mono` tabular numerals)
- **Backend API**: Node.js + Express (`server.ts`) with multi-tenant context middleware (`getContext`) and role guard middleware (`requireRole`)
- **AI Engine**: Server-side `@google/genai` SDK (`gemini-4-hydrogen` with structured `responseSchema`)
- **Data Model & Seed**: Prisma PostgreSQL schema (`prisma/schema.prisma`) + rich multi-tenant seed dataset (`server/seed.ts`) containing **128 realistic customer signals** across 4 channels and 5 themes for `Acme Corp`, plus an isolated `Finova Global` workspace.

---

## Local Setup & Commands

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and set your `GEMINI_API_KEY` (or configure it in **Settings > Secrets** in AI Studio):
   ```env
   GEMINI_API_KEY="your_gemini_api_key"
   ```

3. **Run development server (Port 3000)**:
   ```bash
   npm run dev
   ```

4. **Typecheck & Production Build**:
   ```bash
   npm run lint
   npm run build
   npm start
   ```
