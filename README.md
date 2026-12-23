# Titanbody

Personal training and consulting platform focused on wellbeing, health, and success.

**Stack:** NestJS + Prisma API, PostgreSQL, Next.js (App Router) web, Flutter instructor + student apps.

## Phases on this branch (0–5)

### Phase 0 + 1 — foundations + instructor vertical

- Monorepo layout (`api/`, `web/`, `apps/`)
- Auth (JWT) with roles `root` | `instructor` | `student` and multi-tenant `tenant_id`
- Student CRUD with generated access credentials
- Global + custom exercises with L1/L2 muscle filters
- Exercise execution media (GIF preferred; MP4/WebM also accepted) uploaded to the API and served from `/uploads/`
- Training program CRUD (lists/series/reps, weeks|cycles, completions, due-date alerts)
- Instructor + student portals with brand tokens

### Phase 2 — pricing + attendance

- Pricing history & control (monthly / hourly / with reposition)
- Check-in with instructor id, datetime, geolocation
- Miss & reposition when pricing is `hourly_with_reposition`

### Phase 3 — medical + Flutter apps

- Medical history templates/records (web + Flutter)
- Flutter instructor and student apps for Basic flows

### Phase 4 — Gain Control

- Body measurements + period comparison with deltas
- Module entitlements gating (web + Flutter)

### Phase 5 — Commercial

- Public hotpage (`/signup`): select modules, then create instructor account
- In-app plan/module upgrades (`/instructor/plan`)
- Root admin (`/admin`): activate / deactivate instructors

**Note:** WhatsApp notification integration was removed from product scope. Student contact fields may still store a WhatsApp number as contact info only.

## Prerequisites

- Node.js 20+
- Docker + Docker Compose (for Postgres) — optional; any Postgres matching `DATABASE_URL` works
- npm 10+

## Quick start

```bash
# 1. Start Postgres
docker compose up -d postgres

# 2. Install dependencies
npm install

# 3. Configure API env
cp .env.example api/.env

# 4. Migrate + seed demo users
cd api && npx prisma migrate deploy && npx tsx prisma/seed.ts && cd ..

# 5. Run API (http://localhost:3001)
npm run dev:api

# 6. Web (http://localhost:3000)
cp .env.example web/.env.local
npm run dev:web
```

### Docker notes (Arch / CachyOS)

1. Your user must be in the `docker` group, then **re-login** (or `newgrp docker`) so `docker compose` can talk to the socket.
2. The daemon must be running: `sudo systemctl enable --now docker`
3. If `docker.service` fails with iptables/nftables NAT errors (`CHAIN_ADD failed … PREROUTING`), reset and restart after fixing host nftables/iptables, e.g. `sudo systemctl reset-failed docker && sudo systemctl start docker`. Confirm with `docker info` before `docker compose up -d postgres`.

Compose file credentials match `.env.example` (`titanbody` / `titanbody` on `127.0.0.1:5432`).

### Seeded demo accounts

| Role       | Email                         | Password    |
|------------|-------------------------------|-------------|
| Root       | `root@titanbody.local`        | `Root123!`  |
| Instructor | `coach@titanbody.local`       | `Coach123!` |
| Instructor | `coach.basic@titanbody.local` | `Coach123!` |
| Student    | `aluno@titanbody.local`       | `Aluno123!` |

Hotpage: http://localhost:3000/signup

### Exercise execution media

Instructors attach a GIF (or MP4/WebM) when creating or editing a custom exercise. The API stores files under `api/uploads/` (override with `UPLOADS_DIR`) and serves them at `http://localhost:3001/uploads/...`. Seeded samples: Back Squat, Bench Press, and the custom Band Glute Bridge.

## Project layout

```
api/     NestJS API + Prisma
web/     Next.js (hotpage, instructor, student, admin)
apps/    Flutter instructor + student
```

## Brand

Deep Cypress `#1B3B36`, Eucalyptus Sage `#5C8374`, Burnished Gold `#D4AF37`, Alabaster Stone `#F7F6F2`.
