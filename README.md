# Titanbody

Personal training and consulting platform focused on wellbeing, health, and success.

**Stack:** NestJS + Prisma API, PostgreSQL, Next.js (App Router) web, Flutter apps (stubs in Phase 0/1).

## Phases on this branch (0–2)

### Phase 0 + 1 — foundations + instructor vertical

- Monorepo layout (`api/`, `web/`, `apps/` stubs)
- Auth (JWT) with roles `root` | `instructor` | `student` and multi-tenant `tenant_id`
- Student CRUD with generated access credentials
- Global + custom exercises with L1/L2 muscle filters
- Training program CRUD (lists/series/reps, weeks|cycles, completions, due-date alerts)
- Instructor + student portals with brand tokens
- WhatsApp **stub** (logs payloads)

### Phase 2 — pricing + attendance

- Pricing history & control (monthly / hourly / with reposition); instructor pricing UI
- Check-in with instructor id, datetime, geolocation (browser geo + manual lat/lng fallback)
- Miss & reposition flows when pricing is `hourly_with_reposition`
- Student portal: check-ins, missed classes, repositions

### Phase 3 — medical + Flutter apps

- Medical history: default checklist, instructor custom templates, multiple records per student; instructor + student web UIs
- Flutter instructor app: auth, students, exercises, programs, attendance, medical
- Flutter student app: profile, programs, attendance, medical; Gain Control tab inactive when module off
- `GET /entitlements/me` for module gating

### Phase 4 — Gain Control

- Body measurements over time; period comparison with delta column
- Entitlement flag per tenant (`PATCH /entitlements/modules`); seed coach with module ON + basic-only coach OFF
- Web + Flutter instructor/student UIs (inactive when not entitled)

### Deferred (later phases)

- Commercial hotpage / module upgrades
- Real WhatsApp provider
- Full Flutter device builds (Android SDK / cmake not required for source; `flutter analyze` locally)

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
