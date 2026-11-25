# Titanbody

Personal training and consulting platform focused on wellbeing, health, and success.

**Stack:** NestJS + Prisma API, PostgreSQL, Next.js (App Router) web, Flutter apps (stubs in Phase 0/1).

## Phase 0 + Phase 1 (this branch)

Foundations + basic instructor vertical:

- Monorepo layout (`api/`, `web/`, `apps/` stubs)
- Auth (JWT) with roles `root` | `instructor` | `student` and multi-tenant `tenant_id`
- Prisma schema for users, tenants/instructors, students, muscle groups, exercises, pricing stubs, medical stubs, training programs, attendance stubs
- Student CRUD with generated access credentials
- Global + custom exercises with L1/L2 muscle filters
- Training program CRUD (lists, series/reps/comments, weeks/cycles, completion counting, due-date alerts)
- Instructor + student web portals with brand tokens
- WhatsApp notification **stub** (logs payloads, no real sends)

### Deferred (later phases)

- Attendance / check-in geolocation, miss/reposition flows
- Gain Control measurements module
- Flutter app polish (folders are stubs only)
- Commercial hotpage / module upgrades
- Real WhatsApp provider

## Prerequisites

- Node.js 20+
- Docker + Docker Compose (for Postgres)
- npm 10+

## Quick start

```bash
# 1. Start Postgres
docker compose up -d postgres

# 2. Install dependencies
npm install

# 3. Configure API env
cp .env.example api/.env
# defaults use 127.0.0.1:5432 — adjust if needed

# 4. Migrate + seed demo users
cd api && npx prisma migrate deploy && npx tsx prisma/seed.ts && cd ..

# 5. Run API (http://localhost:3001)
npm run dev:api

# 6. In another terminal — configure web + run (http://localhost:3000)
cp .env.example web/.env.local
# ensure NEXT_PUBLIC_API_URL=http://localhost:3001 in web/.env.local
npm run dev:web
```

### Seeded demo accounts

| Role       | Email                    | Password    |
|------------|--------------------------|-------------|
| Root       | `root@titanbody.local`   | `Root123!`  |
| Instructor | `coach@titanbody.local`  | `Coach123!` |
| Student    | `aluno@titanbody.local`  | `Aluno123!` |

## Project layout

```
api/     NestJS API + Prisma
web/     Next.js instructor & student portals
apps/    Flutter instructor/student stubs (Phase 0/1)
```

## Brand

Deep Cypress `#1B3B36`, Eucalyptus Sage `#5C8374`, Burnished Gold `#D4AF37`, Alabaster Stone `#F7F6F2`.
