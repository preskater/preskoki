# PreskOki 🎉

A playful, phone-first, play-money party casino. Friends join a private room by
link, bet silly **Preskoins** on fast rounds, and the host picks the next game
after every round. No signup wall, no purchases, no cash-out, no real-money
gambling.

This is the first playable version.

## What is in this version

- **Private party rooms** — create a room, share a 5-letter code or link, and
  friends join instantly as guests.
- **Pick a game each round** — the host chooses the next game from a party hub.
  Solo players get a private arcade with the same games.
- **Majority Rules** — an original group game. Everyone secretly picks one side
  of a silly question and bets on it. The side with the most votes wins; ties
  refund every stake.
- **Red or Black** — a compact roulette table with red/black, lucky zero, odd,
  even, low and high bets.
- **Blackjack** — hit, stand or double against the dealer. Natural blackjack
  pays 3:2; dealer stands on all 17s. Supports a shared table with up to six
  seated players and private hole cards.
- **Lucky Reels** — a solo three-reel slot with two-cherry and triple-match
  payouts.
- **Preskoins wallet** — everyone starts with 1,000, every change is recorded in
  an append-only ledger, and players under 200 can grab a free +500 top-up.
- **Phone-first, playful UI** — bold party styling, a mobile layout, reduced
  motion support and accessible primitives from
  [ui-sdk](https://ui-sdk.dev).

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16.5 App Router, React 19, TypeScript, Cache Components enabled |
| UI primitives | `@ui-sdk/react` + `@ui-sdk/core` with a custom PreskOki theme |
| Motion | `motion` (Motion for React) via `LazyMotion` + `m`, with Motion AI Kit (`/motion` skill and docs MCP) |
| Languages | English and French via App Router `[lang]` routes, a locale proxy and server-loaded dictionaries |
| Analytics | Vercel Web Analytics and Speed Insights, with room codes redacted before events are sent |
| Auth | Better Auth 1.7 with anonymous (guest) sessions |
| Data | Prisma ORM 8 contract-first (`src/prisma/contract.prisma`) + PostgreSQL |
| Local services | Docker Compose (PostgreSQL 17 on port 5433) |
| Tests | Vitest for pure game engines, Playwright for browser smoke flows |
| Package manager | npm (`package-lock.json`) |
| Hosting target | Vercel |

## Run it locally

Requirements: Node 22+, npm, Docker Desktop (or another local PostgreSQL 17).

```bash
npm install
docker compose up -d
cp .env.example .env
# Put a real secret in .env: openssl rand -base64 32
npm run db:init       # creates the PreskOki tables and contract signature
npm run auth:migrate  # creates the Better Auth tables
npm run dev
```

Open <http://localhost:3000>.

`docker compose` uses host port **5433** so it does not fight with other local
Postgres instances on 5432.

### Useful scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` | Emits the Prisma contract and builds for production |
| `npm run test` | Game engine tests |
| `npm run test:e2e` | Playwright smoke tests (starts or reuses the dev server) |
| `npm run lint` | ESLint |
| `npm run contract:emit` | Regenerate `contract.json` and `contract.d.ts` after editing the contract |
| `npm run db:init` | Apply the contract to an empty database (first-time setup) |
| `npm run db:migrate` | Apply planned migrations (used for deploys) |
| `npm run db:update` | Push contract edits directly in development |
| `npm run auth:migrate` | Run Better Auth migrations for the auth tables |

After editing `src/prisma/contract.prisma`, run `npm run contract:emit` and either
`npm run db:update` (dev) or plan/apply a migration before deploying.

## Languages

The app is available in **English** (`/en`) and **French** (`/fr`).

- `src/proxy.ts` redirects unprefixed URLs such as `/` and `/table/CODE` to the
  visitor's locale, checking the `NEXT_LOCALE` cookie and then
  `Accept-Language`.
- UI copy lives in `src/i18n/messages/en.json` and `fr.json`. Both files must
  keep the same structure; `src/i18n/messages.test.ts` checks parity.
- Routes live under `src/app/[lang]/`. The server layout loads the dictionary
  and passes it to the client `MessagesProvider`; components read copy and
  formatting helpers through `useI18n()`.
- API routes stay locale-neutral and return stable error codes, which the UI
  translates. Ledger notes are stored as keys such as `ledger.rouletteBet`.
- A language switcher in the headers preserves the current room and page.

## How the game logic is protected

- **Server-authoritative outcomes.** All randomness comes from Node's
  `crypto.randomInt`. The client sends intents; it never decides a card, spin
  or payout.
- **Append-only chip ledger.** Bets debit, payouts and top-ups credit, and every
  movement writes a `LedgerEntry`. Player balances and ledger rows change in the
  same database transaction.
- **Idempotent actions.** Each client action carries an `actionId`; retries of
  the same action are ignored.
- **Serialised round mutations.** Actions lock the room and round row with
  `FOR UPDATE`, advance the round version, and roll back if the version moved.
- **Timers resolve lazily and safely.** Party rounds advance when polled or
  acted on; the transition and its payouts commit atomically, so a payout is
  never credited twice.
- **Hidden information stays hidden.** Blackjack hole cards never leave the
  server while a hand is in progress, and other players' Majority Rules votes
  are only included in the reveal.
- **Preskoins are pretend.** There is no purchase path and no cash-out.

## Deploying to Vercel

Production is **https://preskoki.com**. Only pushes to `main` deploy to
production — pushes to other branches and pull requests do not create preview
deployments.

- The `Deploy production` GitHub Actions workflow
  (`.github/workflows/deploy-production.yml`) runs on `push` to `main` only.
- It authenticates to Vercel with GitHub OIDC via
  `vercel/authenticate-cli-action`; there is no long-lived Vercel token stored
  in GitHub. The OIDC policy restricts tokens to this repository, the `main`
  branch, push events and the `preskoki` project, with deploy permission only.
- `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` are repository variables, not secrets.
- `vercel.json` sets `git.deploymentEnabled` so that, if the project is ever
  connected to native Vercel Git integration, only `main` branches are deployed
  automatically.

Infrastructure setup, if recreating the environment:

1. Create the Vercel project with framework preset **Next.js**, install command
   `npm install`, build command `npm run build`.
2. Provision **Prisma Postgres** from the Vercel Marketplace and connect it to
   the project. Its integration supplies `DATABASE_URL`, `DATABASE_URL_POOLED`
   and related variables. The app runtime prefers the pooled URL.
3. Set `BETTER_AUTH_SECRET` (32+ random bytes) and, for Production,
   `BETTER_AUTH_URL=https://preskoki.com`. Preview deployments use
   `VERCEL_URL` automatically.
4. Point the migration commands at the production database once:
   ```bash
   DATABASE_URL="postgresql://…" npm run db:migrate
   DATABASE_URL="postgresql://…" npm run auth:migrate
   ```
   The app tables are managed by the Prisma migration in
   `migrations/app/20261231T2259_init`; future contract changes should be planned
   as new migrations with `prisma migration plan`.
5. Attach `preskoki.com` as the production domain and redirect
   `www.preskoki.com` to it with a 308.

The Vercel MCP server is configured for OpenCode in `opencode.json`
(`https://mcp.vercel.com`). Run `opencode mcp auth vercel` once to connect it.

## Project layout

```text
src/
  app/                     App Router pages and API route handlers
    page.tsx               Home / entry screen
    table/[code]/          Party room and solo arcade table
    api/rooms/…            Room, action and game-selection endpoints
  components/              Client UI (home, table, game stages, wallet)
  lib/
    games/                 Pure, testable games + rules
      blackjack.ts
      roulette.ts
      majority.ts
      slots.ts
      index.ts             Shared state dispatch and public views
    rooms.ts               Round lifecycle, locking, payouts
    players.ts             Guest profiles, wallet ledger, top-ups
    auth.ts                Better Auth server config
  prisma/                  Prisma 8 contract, emitted artefacts, runtime
e2e/                       Playwright smoke tests
migrations/app/            Prisma migration(s)
compose.yaml               Local PostgreSQL
```

## Known limits of v1

- **Realtime transport is polling** (once per second while a table is visible),
  not WebSockets. It is simple and works well on Vercel; a WebSocket/Redis
  fan-out can replace the transport without changing the game engine contract.
- **Accounts are guest-only.** Better Auth issues anonymous sessions; linking an
  email/social login, saved cosmetics and cross-device history are next.
- **Cosmetics are not built yet.** The plans for table themes, card backs,
  avatars and emotes have not shipped in this version.
- **No public matchmaking, free-text chat or moderation tools.** Interaction is
  currently table reactions through bets and results; stickers/emotes are next.
- **No host migration.** If the host leaves, the room stays with them.
- **No rate limiting** on API routes yet.
- Preskoins have zero real-money value and there is no purchase or cash-out path.
