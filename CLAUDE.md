# CLAUDE.md

@AGENTS.md

## Project

**Multiverse Match**: take-home for Conexa (Frontend Developer, Next.js). Compares two Rick & Morty characters and lists the episodes only #1 appears in, shared ones, and only #2. Statement: `.claude/docs/challenge.md`, wireframe: `.claude/docs/wireframe.jpeg`. Evaluated on Functionality, Code Quality, UI/UX, Creativity, Testing.

Stack: Next.js 16.5 (App Router, Turbopack) · React 19 · TypeScript strict · CSS Modules · Zustand 5 · Vitest 5 + React Testing Library · Playwright. API: REST `https://rickandmortyapi.com/api`.

## Source-of-truth docs (read the relevant one before changing that area)

| Doc | Covers |
|---|---|
| `.claude/docs/design-patterns.md` | Architecture, folder layout, patterns, forbidden list, scope priorities |
| `.claude/docs/rendering-strategies.md` | SSR, data cache, what is a client component and why |
| `.claude/docs/testing-strategy.md` | Test pyramid, fake repository, navigation mock, test catalog, E2E selectors |
| `.claude/skills/pastel-ops-ui/SKILL.md` | Visual system: tokens, typography, components. Use it for ANY UI change |

## Architecture rules (short version)

- `src/app/` only composes features; `page.tsx` awaits `searchParams` → `parseSelection` → one `<Suspense>` per section.
- `src/features/{characters,episodes,selection,favorites}`: `components/` presentational (props only, no store/router/fetch), `containers/` (server: call loaders; client: URL/store/transitions), `loaders/`, `domain/` (pure), `index.ts` = public API. Cross-feature imports only through `index.ts`.
- `src/services/`: the only code that knows the API. `CharacterRepository` interface, REST implementation, adapters, `repository.ts` composition root.
- Repository injected **by parameter** (loaders' first arg; `useFavoriteCharacters(ids, repo?)`). No React Context for DI.
- State ownership: selection + pages → URL (`?c1&c2&p1&p2`); server data → repository + loaders (`fetch` with `next: { revalidate: 1 day }`, `cacheComponents` OFF); favorites → Zustand `persist` (`rm-favorites-v1`, IDs only, `skipHydration`).
- Loaders return `LoadResult` / `EpisodesView` unions, never throw for expected API errors. Episodes are not requested until both characters are selected.
- Core rule `splitEpisodes` is pure (`src/features/episodes/domain/`).
- No `any`, no Redux, no server data in stores.

## UI conventions

- Only `--po-*` CSS variables from `src/app/globals.css` (Pastel Ops). Color = meaning: Character #1 lime, Character #2 coral, shared lilac; status Alive mint / Dead coral / unknown line.
- Mono uppercase for metadata labels, grotesque for content. Text on pastel is always `--po-ink` (AA contrast; `--po-muted` is `#66635B` on purpose).
- Accessibility is tested (axe in E2E): keep `aria-pressed` on cards, `<section aria-labelledby>` per section, and the exact section titles and accessible names. E2E specs depend on them; if you rename UI copy, update `e2e/` and component tests together.

## Commands

```bash
npm run dev                  # http://localhost:3000
npm run lint && npm run typecheck
npm run test:run             # unit + component (fast)
npm run test:e2e             # Playwright, desktop + Pixel 7, builds and starts prod server
```

Before calling a change done: lint, typecheck and `test:run` green; run `test:e2e` when UI, selectors or routing changed. E2E uses the live API (Rick 1 + Summer 3 → 9 / 42 / 0).

## Testing rules

Behavior-first (`getByRole`, `userEvent`, `within(section)`), no snapshots, no fixed waits. Mock `next/navigation` with `vi.mock('next/navigation', () => import('@/test/mockNavigation'))` and call `resetNavigationMock()` in `beforeEach`. Only repository tests stub `fetch`; everything else uses `createFakeRepository()` from `src/test/fakeRepository.ts`. Reset the favorites store in `beforeEach`.

## Git

Conventional commits, one per work unit. Never add `Co-Authored-By` or AI attribution. Remote: `origin` (GitHub, public), branch `main`.

## Status (checkpoint)

Phases 0–6 of the plan done: 131 unit tests, 30 E2E, CI workflow, README. Pending: Vercel deploy and filling the `<!-- CI_BADGE -->` / `<!-- DEPLOY_URL -->` placeholders in README; upcoming UI changes.
