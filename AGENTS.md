<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## ui-sdk

Before using ui-sdk, follow the `ui-sdk` skill if it is installed, and read
`node_modules/@ui-sdk/react/docs/llms.txt`. Import each component from its own
entry (for example `@ui-sdk/react/button` and `@ui-sdk/react/dialog`) and keep
PreskOki's own styles in `src/app/globals.css`.

## Motion

Motion AI Kit is installed for this project: the `/motion` skills live in
`.opencode/skills` and the hosted docs MCP is configured in `opencode.json`.
For animation work, follow the `motion` skill, use `motion/react`, and use the
lightweight `m` components under the `LazyMotion` + `MotionConfig` provider in
`src/components/motion/MotionProvider.tsx` (with the shared springs in
`src/lib/motion-tokens.ts`). Do not import `motion` components directly while
`LazyMotion strict` is active. Keep animations on transform and opacity, but
never start server-rendered primary content at `opacity: 0` — that delays
FCP/LCP until hydration. Use transform-only variants for primary content and
reserve opacity animations for transient UI mounted after interaction. The
`domAnimation` feature pack loads lazily through `features.ts`.

## Internationalization

All user-facing text belongs in both `src/i18n/messages/en.json` and
`src/i18n/messages/fr.json`; keep their structures identical (tests check
parity). Client components read copy and locale-aware formatting through
`useI18n()`. Server APIs return stable error codes rather than localized
strings, and ledger `note` fields store translation keys. Pages live under
`src/app/[lang]/`; `src/proxy.ts` handles locale detection and redirects.
When adding a page link, include the current `locale` prefix.

## PreskOki notes

- The app data contract is `src/prisma/contract.prisma` (Prisma ORM 8). After
  editing it, run `npm run contract:emit`, then `npm run db:update` locally or plan a
  migration. Do not edit emitted `contract.json` / `contract.d.ts` by hand.
- Game rules and RNG stay server-side in `src/lib/games`. The client only sends
  intents (`src/lib/rooms.ts`), and all chip changes go through the ledger
  helpers in `src/lib/players.ts`.
- Guest identity is a Better Auth anonymous session; the display name and
  wallet live in the `Player` table keyed by the Better Auth user id.
- Party rooms currently sync by one-second polling. Do not assume a WebSocket is
  present.
- Never add a purchase or cash-out path for Preskoins: this is a play-money
  product.
