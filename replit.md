# Loopmark — TikTok Account Control

Loopmark is a private control center for reviewing and cleaning up a user's TikTok reposts with explicit approval before any removal.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/tiktok-account-control` — the web experience, branded Clerk login, dashboard, review queue, activity, notifications, and settings.
- `artifacts/api-server/src/routes/control.ts` — account-control API routes and the safe preview data flow.
- `lib/api-spec/openapi.yaml` — source of truth for generated API client and validation schemas.
- `artifacts/tiktok-account-control/src/index.css` — visual theme and responsive layout tokens.

## Architecture decisions

- The app uses official Clerk authentication and protects all account-control API routes with the active user session.
- Cleanup is approval-first and batch-based; the server never reports a removal when the official TikTok API is unavailable.
- The current preview uses clearly labeled sample reposts until the official TikTok connector is enabled.

## Product

Users can create an account, review a repost queue, run scans, select a batch, see activity and notifications, and tune scan/approval settings. TikTok live account actions require the official TikTok connector.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
