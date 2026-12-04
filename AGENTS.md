<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# ASDP Workspace — agent rules

Web app that manages DST projects through the ASDP framework. Read `docs/ARCHITETTURA.md`
before any non-trivial change: it defines the sources of truth, the flows and the milestones.

**Work log**: read `docs/STATO.md` at the start of every session: it says where the work stopped,
what is in progress and what comes next; `docs/ROADMAP.md` holds the ordered priority list
(one item at a time, top first). Update it at the end of every step (also in the middle
of a plan), including decisions, environments touched and what is not committed yet. Unplanned
items go to `TODO.md`.

The commit that does, closes or changes a `ROADMAP.md` or `TODO.md` item updates that item in the same commit
(deleted if done and tested, otherwise one line on what is left), and `STATO.md` if the restart point changed. Do not
leave the alignment for the end of the work or for the merge.

Keep the three files short (rules also in each file's header):
- `STATO.md`: only what is needed to restart; no history (CHANGELOG, commits), no lists git can give, no
  copies of other files; a decision stays only if it is a constraint still in force that the code does not show.
- `ROADMAP.md`: only decided work, about 10 active items; a done and tested item is deleted, not moved; an item
  that cannot start goes under «In attesa» with its blocker in one line. Item numbers are fixed IDs.
- `TODO.md`: only concrete problems, debts, deadlines and conditions; ideas one line each, at most 5. An item
  moved, done or dropped is deleted, with no pointer left; a «not now» decision is not an item.
- On every merge to `master`, remove from the three files what that version closed. The project skill
  `pulizia-docs` (`.claude/skills/pulizia-docs/`) does a full cleanup on request.

## Commands

| Task | Command |
|---|---|
| Dev server | `pnpm dev` |
| Local production build, real speed (port 4101, can run next to the dev server) | `pnpm prod` |
| Typecheck | `pnpm exec tsc --noEmit` |
| Lint | `pnpm lint` |
| Build | `pnpm build` |
| Local Supabase (needs Docker) | `pnpm exec supabase start` / `pnpm exec supabase db reset` |
| RLS tests (pgTAP, local Supabase) | `pnpm exec supabase test db` |
| Unit tests (Vitest, pure modules in `src/lib/`) | `pnpm test` |
| New migration | `pnpm exec supabase migration new <name>` |
| Release the current `feat/` branch: checks, version and CHANGELOG, commit, push, merge into `master`, cloud migrations, tag, deploy check (project skill `.claude/skills/rilascio/`, manual only) | `/rilascio` |

Run typecheck, lint, unit tests and build before declaring a change done, and check the Guida
(rule below).

## Stack facts that differ from older defaults

- Next.js 16: `src/proxy.ts` replaces `middleware.ts`; Cache Components is on, so any read of
  `cookies()`/session/DB must sit behind `<Suspense>` (see the layout in `src/app/(app)/layout.tsx`).
- Supabase via `@supabase/ssr`: server client in `src/lib/supabase/server.ts`, session refresh in
  `src/lib/supabase/proxy.ts`. Use `auth.getClaims()`, not `getSession()`, on the server.
- shadcn/ui uses Base UI primitives (no `asChild`); `cn` comes from the `cn` package.
- Zod 4 (`z.email()`, not `z.string().email()`).

## Rules

- **Permissions live only in Postgres RLS.** Query with the user's client; never filter by user
  in TypeScript as a security measure. The service role is allowed only in webhook handlers and
  in the account actions of Amministratore → Utenti (invite, resend access, delete;
  `src/lib/supabase/admin.ts`, after checking `is_admin()` with
  the user's client), and in the document reindex (`reindexProject` in `src/lib/documents/`,
  after checking admin or PM with the user's client: the index is written only from GitLab);
  key in `SUPABASE_SERVICE_ROLE_KEY`.
- **Documents live in GitLab**, not in Supabase. Supabase holds an index derived from GitLab and
  app-only data (see ARCHITETTURA §3).
- **One service layer for documents**: `src/lib/documents/` (server-only) does every document
  read/write with the user's Supabase client. Server actions and the MCP tools are thin adapters
  on top of it; never call GitLab from a page, action or tool directly.
- **Schema changes only through new migration files** in `supabase/migrations/`; never edit an
  applied migration.
- **Language**: UI text and team docs in Italian; code, identifiers and code comments may be
  Italian or English but stay consistent within a file.
- **Secrets** only in server env vars without the `NEXT_PUBLIC_` prefix.
- Minimal changes: no unrequested abstractions, options or dependencies.
- **The Guida is part of every change.** `src/content/guida/*.md` (index in `src/lib/guida.ts`) is
  what users read in `/guida`, in the in-page «?» help and what Claude reads through `read_guide`.
  Any change to how the app or the framework works — a screen, a button or its label, a flow, a
  permission, a state, a document type, a phase or gate rule, an MCP tool users are told to use —
  updates the matching Guida pages in the same change. Before declaring the work done, search the
  Guida for the labels and steps you touched. A section title used by `GUIDA_AIUTO`
  (`src/lib/guida.ts`) is renamed in both places. If nothing in the Guida needs to change, say so
  in the final report.
- **Design system**: read `DESIGN.md` before any UI work. Use only its tokens (CSS variables in
  `src/app/globals.css`, Tailwind classes built on them); no hard-coded colors, radii or spacing.
  The source is the Claude design system (workflow below); `DESIGN.md` is its copy in the repo,
  edited by hand only to follow it.
- **Simple code over design fidelity**: prefer stock shadcn/ui components and the simplest code.
  The tokens stay mandatory; if the app drifts from the design system, realign the design system.

## Versions and changelog

Semver, same rules as `dst-claude-skills`. The only source is `version` in `package.json`; the
sidebar and the MCP `serverInfo` read it through `src/lib/version.ts`.

- `PATCH`: fixes and text corrections. `MINOR`: new features (a milestone piece, a new MCP tool,
  a new screen). `MAJOR`: breaking changes (e.g. an MCP tool removed or renamed, a parameter made
  required).
- While `MAJOR` is `0`, a breaking change bumps `MINOR`. `1.0.0` only on an explicit team
  decision. When in doubt pick the lower level and say why in the changelog.
- Any change to the MCP server (`src/lib/mcp/`: a tool, its parameters or description, the
  server instructions) bumps `version` in the same change, even before a merge: clients show it
  in `serverInfo`, so a changed server never keeps the old number. Add or update its
  `CHANGELOG.md` entry at the same time.
- Before merging to `master`: bump `version`, add an entry at the top of `CHANGELOG.md` (Italian,
  format in the file, with the tests run), then tag `X.Y.Z` on `master`. A released version is
  never reused.

## Design system workflow

One-way flow, the design system lives on Claude:

```
Claude design system "ASDP Workspace" (https://claude.ai/artifact/H39pAx9J9V8EEgpoeHGu5B)
  → DESIGN.md → src/app/globals.css → components
```

The artifact holds `project/tokens.json` (every token, same names as the CSS variables),
`project/README.md` (usage rules) and one card per component; read them with the Artifact tool
(`read` with `path`). No script syncs it: the sync is done by hand, in a Claude session.

**When the design system changes on Claude**
1. Read `project/tokens.json` and `project/README.md` from the artifact.
2. Update `DESIGN.md` to match (front matter = tokens, sections = rules), then the same CSS
   variables in `src/app/globals.css`. Change nothing else unless a component rule changed.
3. Run typecheck, lint and build; check the affected pages in the browser.

**When the app's design changes first** (a new token, a changed component): change
`globals.css` and `DESIGN.md` in the same change, then realign the artifact (its
`tokens.json`, README and the component card) before closing the work.

**When building a new screen**
1. Read `DESIGN.md` (components section).
2. Build it with the shadcn components in `src/components/ui/` and the tokens.
3. If the screen needs a component `DESIGN.md` does not describe, use the stock shadcn one and
   mention it. If it needs a missing token, stop and ask: it is added to the design system first.

**Token mapping**: a color in the `DESIGN.md` front matter is the CSS variable of the same name
(`primary` → `--primary`); `rounded.DEFAULT` → `--radius` (the rest of the radius scale is
derived in `@theme inline`); fonts Roboto Flex / JetBrains Mono → `--font-sans` / `--font-mono`
(set in `src/app/layout.tsx`). Type styles and spacing have no CSS variable: use the matching
Tailwind classes listed in `DESIGN.md`.

The theme is dark only.

## Layout

```
src/app/login/            login page + server actions (login, logout)
src/app/(app)/            authenticated area: layout with sidebar, one folder per section
src/app/auth/confirm/     invite link (token_hash) → /imposta-password
src/app/api/mcp/          MCP server (Streamable HTTP, Bearer JWT from Supabase OAuth)
src/app/oauth/consent/    OAuth consent page for MCP clients (Claude)
src/components/ui/        shadcn components (generated, edit only when needed)
src/lib/supabase/         Supabase clients (admin.ts: service role, see the rule above; token.ts: Bearer JWT for MCP)
src/app/(app)/preferenze/ personal preferences of the user (help on/off), table user_preferences
src/content/guida/        Guida pages (Italian Markdown), shown in /guida, in the «?» page help and by read_guide
src/lib/guida.ts          Guida index, page → section map of the «?» help (GUIDA_AIUTO)
src/components/page-help.tsx  the «?» next to a page title: opens its Guida section in a Sheet
src/lib/labels.ts         Italian labels of the schema enums
src/lib/percorso.ts       Percorso rules (open steps, next step and its action, turn, product review, map phases, tab affordances): derivePath and percorsoActions, pure and client-safe; data loaded by loadPathInput in project-steps.ts, the tab picks its intervention in loadPercorso (progetti/[id]/document-list.tsx)
src/lib/document-status.ts  document state rules (edit/approve, approval steps, changes requested, overdue, T1.4 questions), pure and client-safe
src/lib/gitlab.ts         GitLab REST client (server-only, GITLAB_URL / GITLAB_TOKEN)
src/lib/documents/        document service layer shared by UI and MCP
src/lib/fathom.ts         Fathom API client (server-only, per-user API key, feature on with FATHOM_TOKEN_KEY)
src/lib/icescrum.ts       iceScrum API client (server-only, per-user token; on with ICESCRUM_URL + ICESCRUM_TOKEN_KEY and the admin switch); backlog export rules in icescrum-backlog.ts (pure)
src/lib/workspace.ts      project setup: GitLab group and repos, Teams channel, setup checklist state
src/lib/mcp/              MCP server: tools/ one file per area (thin adapters over src/lib/documents/),
                          shared.ts (helpers, READ/WRITE/DELETE annotations: every tool needs one), instructions.ts, errors.ts
src/proxy.ts              auth gate and session refresh
supabase/migrations/      schema, RLS, framework reference data
supabase/seed.sql         local-only test users and projects
supabase/tests/database/  pgTAP RLS tests
supabase/templates/       auth email templates (invite)
docs/ARCHITETTURA.md      architecture and milestones
docs/STATO.md             work log: current step, open plan, environments (read first, keep updated)
docs/ROADMAP.md           ordered priority list (Italian), checked off one item at a time
TODO.md                   unplanned items (Italian)
CHANGELOG.md              release notes (Italian), one entry per version
DESIGN.md                 design system, copy of the Claude design system (see workflow)
```
