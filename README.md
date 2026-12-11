# Multiverse Match — Rick & Morty episode comparator

<!-- CI_BADGE -->

Pick one character in each column and see which episodes only the first appears in, which ones they share, and which ones only the second appears in. Built with Next.js 16 (App Router) on the [Rick & Morty REST API](https://rickandmortyapi.com/).

**Live demo:** <!-- DEPLOY_URL -->

## Features

- Two independent, paginated character lists (**Character #1** and **Character #2**), with cards showing status and species.
- Three episode sections: **Character #1 - Only Episodes**, **Character #1 & Character #2 - Shared Episodes**, **Character #2 - Only Episodes**.
- **Validation:** the episode sections stay hidden until both characters are selected, and the message says which one is missing. The same character cannot be picked on both sides.
- **Shareable state:** selection and pages live in the URL (`/?c1=1&c2=3&p1=1&p2=1`), so links reproduce the result and the Back button works.
- **Favorites** saved in the browser, with "Use as #1 / #2" shortcuts.
- Loading skeletons per section, error states with Retry, empty states, and a recoverable out-of-range page.
- Responsive (full-width layout, columns stack on mobile, favorites scroll horizontally) and accessible (checked with axe).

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
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm run test:run` | Unit and component tests (Vitest + React Testing Library) |
| `npm run test:coverage` | Same, with coverage |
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
  app/            page.tsx reads the URL and composes the features (no logic)
  features/
    characters/   cards, list, pagination, server loader
    episodes/     splitEpisodes (pure rule), loader, the three sections
    selection/    URL state: parseSelection + useSelectedCharacters
    favorites/    Zustand store (persisted), panel, favorite button
  services/       REST repository + adapters (the only code that knows the API)
  shared/         UI states, status badge, types
```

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
| **Testing pyramid** | Unit tests for the rule, adapters, repository and loaders; component tests from the user's point of view; Playwright for the assembled page (async Server Components can't be rendered by RTL). |

The detailed reasoning lives in the guides this project was built from:

- [`design-patterns.md`](./.claude/docs/design-patterns.md): architecture and patterns
- [`rendering-strategies.md`](./.claude/docs/rendering-strategies.md): SSR, caching and client components
- [`testing-strategy.md`](./.claude/docs/testing-strategy.md): test pyramid and catalog
- [`pastel-ops-ui`](./.claude/skills/pastel-ops-ui/SKILL.md): the "Pastel Ops" visual system

## Notes

- The E2E suite uses the live API (the requests happen on the server, so the browser can't intercept them). Its data is static, and the expected counts were checked against it: Rick (1) + Summer (3) → 9 / 42 / 0.
