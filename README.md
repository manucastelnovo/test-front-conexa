# Multiverse Match — Rick & Morty episode comparator

[![CI](https://github.com/manucastelnovo/test-front-conexa/actions/workflows/test.yml/badge.svg)](https://github.com/manucastelnovo/test-front-conexa/actions/workflows/test.yml)

Pick one character in each column and see which episodes only the first appears in, which ones they share, and which ones only the second appears in. Built with Next.js 16 (App Router) on the [Rick & Morty REST API](https://rickandmortyapi.com/).

**Live demo:** https://test-front-conexa.vercel.app

<!-- Screenshot: docs/screenshot.png, captured from the deployed app (not committed yet). -->

## Features

- Two independent, paginated character lists (**Character #1** and **Character #2**), 10 characters per page, with cards showing status and species.
- Three episode sections: **Character #1 - Only Episodes**, **Character #1 & Character #2 - Shared Episodes**, **Character #2 - Only Episodes**.
- **Validation:** the episode sections stay hidden until both characters are selected, and the message says which one is missing. The same character cannot be picked on both sides.
- **Shareable state:** selection and pages live in the URL (`/?c1=1&c2=3&p1=1&p2=1`), so links reproduce the result and the Back button works.
- **Favorites** saved in the browser, with "Use as #1 / #2" shortcuts.
- **Link previews:** a "Copy link" button, and every shared link gets its own Open Graph image.
- Loading skeletons per section, error states with Retry, empty states, and a recoverable out-of-range page.
- Responsive (full-width layout, columns stack on mobile, favorites scroll horizontally) and accessible (checked with axe).

## Beyond the brief

- **Matchup header:** who is compared (#1 vs #2, in their role colors), right above the three lists.
- **Favorites deck:** a stacked card that opens into a list with `#1` / `#2` shortcuts, persisted per browser.
- **Copy link + Open Graph preview:** the URL is the whole state, so "Copy link" shares the exact comparison, and `/og?c1&c2` renders a 1200×630 preview with both avatars and the three counts (a generic branded card for anything else, never an error).
- **Optimistic selection:** a clicked card is selected instantly: a small shared pending-navigation store shows the requested selection in every section until the URL commits, while the server renders the new comparison.
- **First-visit tour:** nothing is preselected; a tinted card labeled "Click to select" suggests a pick in Character #1, then in Character #2, and the page scrolls to the comparison (on phones it also brings Character #2 into view). It runs once per browser and never on a link that already has both characters.
- **Zero layout shift:** every state (waiting, loading, error, loaded) keeps the same footprint; CLS is 0 in Lighthouse.
- **Section jump on phones:** a floating button always points to the next section (Character #2 → Episodes → back to Character #1), so stacked layouts never need long scrolls.
- **Vercel Speed Insights** for real-user Web Vitals, and **CI** (lint, typecheck, unit with coverage thresholds, E2E) on every push.

## Getting started

Requirements: Node 22+.

```bash
npm install
npm run dev          # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build && npm run start` | Production build and server |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript (`tsc --noEmit`) |
| `npm test` | Vitest in watch mode |
| `npm run test:run` | Feature specs and unit tests (Vitest + React Testing Library) |
| `npm run test:coverage` | Same, with a coverage report (informative; only domain rules and API adapters keep a 100% floor) |
| `npm run test:e2e` | Playwright E2E on desktop and mobile, against a production build (run `npx playwright install chromium` once) |
| `npm run test:all` | Unit + E2E |

### Environment

No variables are required. Optional:

| Variable | Default | Purpose |
|---|---|---|
| `RICK_AND_MORTY_API_URL` | `https://rickandmortyapi.com/api` | Base URL of the REST API for server-side requests (e.g. a mirror or a local mock). The browser-side favorites requests always use the default. |

## Architecture at a glance

```
src/
  app/            page.tsx reads the URL and composes the features (no logic); og/route.tsx renders link previews
  features/
    characters/   cards, list, pagination, server loader
    episodes/     splitEpisodes (pure rule), loaders, the three sections
    selection/    URL state: parseSelection + useSelectedCharacters
    favorites/    Zustand store (persisted), panel, favorite button
    onboarding/   first-visit tour: tourStep (pure rule), persisted store, TourGuide
  services/       REST repository + adapters (the only code that knows the API)
  shared/         UI states, status badge, types
testing/          shared unit-test harness (renderHome, fake repository, navigation mock, fixtures)
e2e/              Playwright, one file per user journey (helpers in e2e/support/)
```

Each feature keeps its own feature specs in `specs/`, and pure rules keep their unit test next to them.

## Key decisions and why

| Decision | Why |
|---|---|
| **REST** over GraphQL | Batch endpoints (`/character/1,3`, `/episode/1,2,3`) cover every need in one request each, with no extra client. |
| **Repository + adapters** | The UI depends on an interface and on domain types, never on API responses. Swapping REST for GraphQL touches one folder. |
| **Pure `splitEpisodes`** | The core rule of the challenge is a framework-free function with `Set` operations, tested in isolation. |
| **Server-side rendering + cached data** | The page reads the URL, so it renders per request, and shared links arrive fully rendered. API responses are public and static, so `fetch` caches them for a day: SSR stays cheap. |
| **Validation on the server** | `loadEpisodesView` does not even request episodes until both characters are selected. |
| **URL as the single source of truth** for selection and pages | Shareable, bookmarkable, Back button works, no state to sync. |
| **Zustand only for favorites** | Favorites are a per-browser preference that survives reloads and is not part of the URL. The store keeps IDs only; details come from the repository. |
| **Dependency injection by parameter** | Loaders receive the repository as an argument, so tests use an in-memory fake instead of mocking `fetch`. |
| **Container / presentational split** | Presentational components take props only, so they are tested without mocks. |
| **A guided first visit instead of a default selection** | Preselecting Rick hid how the page works. The tour shows the two picks instead: its step is a pure function of the URL selection, only "done" is persisted (Zustand, like favorites), and it reacts to the optimistic selection so the scroll happens on the click. |
| **Retry once on 429 / 5xx** | Rate limiting and server errors are usually transient, so the repository retries them once with a short backoff; 404 and other client errors are answered at once (an unknown character offers "Clear selection" instead of a useless Retry). |
| **API base URL from an env var** | `RICK_AND_MORTY_API_URL` points server requests to a mirror or a mock without touching code; the public URL is the default. |
| **Swap button removed on purpose** | A "swap #1 and #2" control between the columns was removed on purpose: each side is changed by picking a card in its own column, one predictable way to edit the selection. |
| **Decorative preview while waiting** | Before both characters are picked, the three columns show a grey skeleton with a "Waiting for…" note, hidden from assistive tech: it reserves the space (no layout shift) and the status text above already says what is missing. |
| **Metadata and OG image read only the characters** | `generateMetadata` and `/og` reuse the page's cached character request and count from episode ids, so link previews never fetch episodes. |
| **Tests organized by functionality** | One feature spec per user-facing functionality (`src/features/<feature>/specs/`): the real loaders over an in-memory repository feed the real UI, and the specs assert what is on screen and the URL; unit tests only for the pure rule, the API adapters and the repository; Playwright for the assembled page (async Server Components can't be rendered by RTL). Mutation-checked: breaking the core behaviors makes specs fail. |

The detailed reasoning lives in the guides this project was built from:

- [`design-patterns.md`](./.claude/docs/design-patterns.md): architecture and patterns
- [`rendering-strategies.md`](./.claude/docs/rendering-strategies.md): SSR, caching and client components
- [`testing-strategy.md`](./.claude/docs/testing-strategy.md): test pyramid and catalog
- [`pastel-ops-ui`](./.claude/skills/pastel-ops-ui/SKILL.md): the "Pastel Ops" visual system

## Notes

- The E2E suite uses the live API (the requests happen on the server, so the browser can't intercept them). Its data is static, and the expected counts were checked against it: Rick (1) + Summer (3) → 9 / 42 / 0.
