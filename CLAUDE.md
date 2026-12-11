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

- `src/app/` only composes features; `page.tsx` awaits `searchParams` → `parseSelection` → one `<Suspense>` per section. The episodes `<Suspense>` is keyed by `${c1}-${c2}`.
- Default selection: a bare `/` (no params at all) redirects to `/?c1=1` (Rick Sanchez, `defaultSelectionHref`). `clear()` keeps an empty key (`?c1=`) when nothing else is left, so deselecting never re-applies the default. E2E that need an empty start use `/?c1=`.
- Selection shows instantly through `useOptimistic` in `useSelectedCharacters`; the column pending dim has a 0.3s delay so fast navigations do not blink.
- `src/features/{characters,episodes,selection,favorites}`: `components/` presentational (props only, no store/router/fetch), `containers/` (server: call loaders; client: URL/store/transitions), `loaders/`, `domain/` (pure), `index.ts` = public API. Cross-feature imports only through `index.ts`.
- `src/services/`: the only code that knows the API. `CharacterRepository` interface, REST implementation, adapters, `repository.ts` composition root.
- Repository injected **by parameter** (loaders' first arg; `useFavoriteCharacters(ids, repo?)`). No React Context for DI.
- State ownership: selection + pages → URL (`?c1&c2&p1&p2`); server data → repository + loaders (`fetch` with `next: { revalidate: 1 day }`, `cacheComponents` OFF); favorites → Zustand `persist` (`rm-favorites-v1`, IDs only, `skipHydration`).
- Loaders return `LoadResult` / `EpisodesView` unions, never throw for expected API errors. Episodes are not requested until both characters are selected.
- Core rule `splitEpisodes` is pure (`src/features/episodes/domain/`).
- No `any`, no Redux, no server data in stores.

## UI conventions

- Only `--po-*` CSS variables from `src/app/globals.css` (Pastel Ops layout, Rick & Morty palette). Color = meaning, through role tokens: `--po-first` (Character #1, cyan like Rick's hair), `--po-second` (Character #2, yellow), `--po-shared` (shared episodes, lime), each with a `-tint`. Components use the role tokens, never the raw color, so recoloring is one line in `globals.css`; `data-accent` values are `first` / `second` / `shared`. Status Alive `mint` / Dead `danger` / unknown `line`; error panels `red`. Ink is deep space navy.
- Mono uppercase for metadata labels, grotesque for content. Text on accents is always `--po-ink` (AA contrast; `--po-muted` is `#536170` on purpose).
- No layout shift: every state keeps the same footprint. Character cards are a fixed 98px (tag slot always rendered, selected = `outline`), the character skeleton mirrors the loaded list, the episodes body and its lead row (waiting banner / skeleton placeholder / `Matchup`) have fixed heights, and the favorites panel reserves its slot before hydration. Keep this when touching those areas.
- Brand: `AppHeader` is a slim bar: the 4-dot logo mark (the color legend: first, shared, shared, second) + mono label + data source; the visible `h1` is "Multiverse Match" in `PageIntro`, on the left of the favorites toolbar, closed by `FlightDivider` (line fading to the right with an animated ship; hidden under `prefers-reduced-motion`). Product copy lives in `src/shared/constants/brand.ts`.
- Favorites list: `#1`/`#2` buttons are gray; only the slot holding the character is pressed and colored (`--po-first` / `--po-second`), the other side is disabled, and clicking the pressed slot clears it. Picking keeps the popover open (it closes with Escape, an outside click or the deck).
- Favorite star: when favorited, the black disc stays and the star is cut out of it with a CSS mask on `::before` (the button itself is not masked, so its focus outline survives).
- Episode column headers: one decoration each, in the column's `-tint` color: a circle (#1), a portal swirl cut by the top edge (shared) and a wave (#2). Header text is positioned above the decoration.
- Accessibility is tested (axe in E2E): keep `aria-pressed` on cards, `<section aria-labelledby>` per section, and the exact section titles and accessible names. E2E specs depend on them; if you rename UI copy, update `e2e/` and component tests together.

## Commands

```bash
npm run dev                  # http://localhost:3000
npm run lint && npm run typecheck
npm run test:run             # unit + component (fast)
npm run test:e2e             # Playwright, desktop + Pixel 7, builds and starts prod server
```

Biome (VS Code extension, no `biome.json`) must report no lint errors; justified exceptions use `biome-ignore` with a reason. Do not run `npx prettier` or the Biome formatter: with no config they rewrite the code to double quotes.

Before calling a change done: lint, typecheck and `test:run` green; run `test:e2e` when UI, selectors or routing changed. E2E uses the live API (Rick 1 + Summer 3 → 9 / 42 / 0).

## Testing rules

Behavior-first (`getByRole`, `userEvent`, `within(section)`), no snapshots, no fixed waits. Mock `next/navigation` with `vi.mock('next/navigation', () => import('@/test/mockNavigation'))` and call `resetNavigationMock()` in `beforeEach`. Only repository tests stub `fetch`; everything else uses `createFakeRepository()` from `src/test/fakeRepository.ts`. Reset the favorites store in `beforeEach`.

## Git

Conventional commits, one per work unit. Never add `Co-Authored-By` or AI attribution. Remote: `origin` (GitHub, public), branch `main`.

## Status (checkpoint)

Phases 0–6 of the plan done plus UI polish: 143 unit tests, 34 E2E (+2 skipped desktop-only/mobile-only), CI workflow, README, Vercel Speed Insights (`<SpeedInsights />` in `layout.tsx`). The swap button was removed on purpose. Pending: filling the `<!-- CI_BADGE -->` / `<!-- DEPLOY_URL -->` placeholders in README.
