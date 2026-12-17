# RealTimeTaskBoard

A collaborative task board with live updates, sign-in and roles.

**Stack:** React + TypeScript (Vite) · Node + Express · Postgres + Prisma · WebSockets · Playwright · GitHub Actions · AWS

## Repo layout

```
apps/web/         React front end
apps/api/         Node back end (REST + WebSocket server)
packages/shared/  API contract: Zod schemas + WebSocket event types
prisma/           Database schema, migrations, seed data
e2e/              Playwright end-to-end tests
.github/workflows CI pipeline
```

See [CONTRACT.md](CONTRACT.md) for the endpoints and events.

## Getting started

Requires Node 24 and Docker.

```bash
npm install
cp .env.example .env
npm run db:up        # start Postgres
npm run db:migrate   # create tables
npm run db:seed      # add a demo user, workspace and board
npm run dev:api      # http://localhost:4000
npm run dev:web      # http://localhost:5173
```

## Checks

These run in CI on every pull request; run them locally before opening one.

```bash
npm run lint         # ESLint
npm run typecheck    # TypeScript, every workspace
npm test             # API integration tests (needs Postgres running and migrated)
```

## Who owns what

| Area | Owner |
|---|---|
| Live updates (WebSocket server + client), board UI, drag and drop, task API | Jacob |
| Docker, GitHub Actions, AWS deployment, load testing | Jacob |
| Sign-in (OAuth), sessions, workspaces, invites, roles and permission checks | Carolyn G |
| Login and settings pages, Playwright E2E tests | Carolyn G |
| `packages/shared`, `prisma/schema.prisma`, `CONTRACT.md` | Both — every change needs both approvals |

## Working agreement

- Small PRs (a day or two of work); the other person reviews every one.
- Pull `main` every day or two.

## Architecture diagram

TODO
