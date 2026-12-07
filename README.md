# AjoRing Web

The member-facing web app for AjoRing. Next.js (App Router) · React · TypeScript · Tailwind CSS.
Its own git repository, deployed independently; it talks to the AjoRing API.

> This app runs in a **Node 20 container**, so the host Node version does not matter.

## Run it (Docker — recommended)

Start the backend first (`../backend`: `docker compose up --build`), then:

```bash
docker compose up        # Next.js dev server in a Node 20 container
```

Open http://localhost:3000. The browser calls the API at `http://localhost:8080/api/v1`
(configurable via `NEXT_PUBLIC_API_BASE_URL`).

## Run it (local Node)

Requires Node 20+ on the host.

```bash
cp .env.example .env.local
npm install
npm run dev
```

## What's here

- `src/lib/api.ts` — typed API client (one place that knows the wire format and error shape)
- `src/lib/auth-context.tsx` — auth state (login / register / logout, refresh-on-401)
- `src/app/login` — sign in / create account
- `src/app/dashboard` — protected page showing the current user (`/me`)

Accounts, transfers and loans screens are added as those API modules land.

## Conventions

- Generate wire types from the API's `openapi.json`; don't hand-copy DTOs (the hand-written
  client here is temporary until codegen is wired up).
- No code duplication; errors are surfaced from the stable `code` field, not English text.
- Commits and PRs carry no co-author / generated-by trailers.
