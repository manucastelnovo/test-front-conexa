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
- No default selection: a bare `/` starts empty (no proxy/redirect) and clearing the last slot navigates to the bare pathname. Instead, a first-visit tour (`src/features/onboarding/`): pure `tourStep` (`first` / `second` / `done`) + `hintTargetId` (first card of the page not selected on the other side: on a first visit, Rick in #1 and, once Rick is picked, Morty in #2), a Zustand `persist` store (`rm-onboarding-v1`, `{ completed }`, `skipHydration`), `useTourHint(slot)` (read by `CharacterSection`, which passes `hint` to `CharacterCard`) and `TourGuide` (client, renders `null`, in `page.tsx` next to `SectionJumpButton` behind its own `<Suspense fallback={null}>`). The tour is active only after hydration while not completed; it follows the optimistic selection and reacts only to forward steps seen in this session: `first`→`second` under 1024px scrolls to Character #2, reaching `done` scrolls to Episodes on the click (all viewports) and completes the tour only once the URL commits the pair (a failed navigation brings the hint back); deselecting only moves the hint; arriving with a full pair completes it silently. Scrolls use `scrollIntoView({ block: 'start' })` (`auto` under reduced motion) and never move focus.
- Selection shows instantly in every container: `useSelectedCharacters` publishes the navigation in flight to a tiny non-persisted external store (`selection/store/pendingNavigation.ts`, not Zustand; the URL stays the source of truth) that settles when that navigation's transition ends (URL committed, superseded, failed or back/forward). While the pair is changing, `EpisodesPanel` shows `EpisodesSectionSkeleton` instead of the stale result. Only page changes dim the column (`isPaging`, 0.3s delay so fast ones do not blink); a selection never does.
- `src/features/{characters,episodes,selection,favorites,onboarding}`: `components/` presentational (props only, no store/router/fetch), `containers/` (server: call loaders; client: URL/store/transitions), `loaders/`, `domain/` (pure), `index.ts` = public API. Cross-feature imports only through `index.ts`.
- `src/services/`: the only code that knows the API. `CharacterRepository` interface, REST implementation, adapters, `repository.ts` composition root.
- Repository injected **by parameter** (loaders' first arg; `useFavoriteCharacters(ids, repo?)`). No React Context for DI.
- State ownership: selection + pages → URL (`?c1&c2&p1&p2`); server data → repository + loaders (`fetch` with `next: { revalidate: 1 day }`, `cacheComponents` OFF); favorites → Zustand `persist` (`rm-favorites-v1`, IDs only, `skipHydration`).
- Loaders return `LoadResult` / `EpisodesView` unions, never throw for expected API errors. Episodes are not requested until both characters are selected.
- Core rule `splitEpisodes` is pure (`src/features/episodes/domain/`, 100% coverage per file enforced in `vitest.config.mts`).
- Link previews: `page.tsx` `generateMetadata` → `getMatchupMetadata` (title `A vs B · Multiverse Match`, `openGraph.images` → `/og?c1&c2`); `src/app/og/route.tsx` renders a 1200×630 `ImageResponse` from `getMatchupPreview` (characters only, counts from episode ids, no episode fetch). Invalid/incomplete pairs get a generic branded card, never an error; the PNG is buffered before responding so a Satori failure falls back too. `metadataBase` = `SITE_URL` in `brand.ts`. Satori cannot read CSS variables, so the route mirrors the `--po-*` values as literals (keep in sync).
- No `any`, no Redux, no server data in stores.

## UI conventions

- Only `--po-*` CSS variables from `src/app/globals.css` (Pastel Ops layout, Rick & Morty palette). Color = meaning, through role tokens: `--po-first` (Character #1, cyan like Rick's hair), `--po-second` (Character #2, yellow), `--po-shared` (shared episodes, lime), each with a `-tint`. Components use the role tokens, never the raw color, so recoloring is one line in `globals.css`; `data-accent` values are `first` / `second` / `shared`. Status Alive `mint` / Dead `danger` / unknown `line`; error panels `red`. Ink is deep space navy.
- Mono uppercase for metadata labels, grotesque for content. Text on accents is always `--po-ink` (AA contrast; `--po-muted` is `#536170` on purpose).
- No layout shift: every state keeps the same footprint. Character cards are a fixed 98px (tag slot always rendered, selected = `outline`); each column shows exactly 10 per page (`CHARACTERS_PAGE_SIZE`, mapped onto the API's 20 in `src/services/`) at natural height, no inner scroll (5×2 grid, 1 column when narrow), and the character skeleton mirrors it with 10 placeholders, the episodes body and its lead row (waiting banner / skeleton placeholder / `Matchup`) have fixed heights, the episodes meta line is single-line with ellipsis, the header action slot (`CopyLinkButton`, fixed 136px) is shorter than the title block, and the favorites panel reserves its slot before hydration. Keep this when touching those areas.
- Tour hint on `CharacterCard` (`hint` prop, `data-hint`): see-through `--po-first-tint` / `--po-second-tint` background, a pulsing `box-shadow` ring and "Click to select" ("Tap to select" under `hover: none`) as plain text in the tag slot, same style as "Selected"; the card itself never moves (stable click target, Playwright stability). The label is `aria-hidden`; screen readers get "Suggested pick to start the comparison" through `aria-describedby`, so the button name stays the character name. Motion pauses on hover/focus and is off under reduced motion (tint and label stay).
- Brand: `AppHeader` is a slim bar: the 4-dot logo mark (the color legend: first, shared, shared, second) + mono label + data source; the visible `h1` is "Multiverse Match" in `PageIntro`, on the left of the favorites toolbar, closed by `FlightDivider` (line fading to the right with an animated ship; hidden under `prefers-reduced-motion`). Product copy lives in `src/shared/constants/brand.ts`.
- Favorites list: `#1`/`#2` buttons are named `Use <name> as Character #N` (`aria-label`); they are gray; only the slot holding the character is pressed and colored (`--po-first` / `--po-second`), the other side is disabled, and clicking the pressed slot clears it. Picking keeps the popover open (it closes with Escape, an outside click or the deck).
- Favorite star: when favorited, the black disc stays and the star is cut out of it with a CSS mask on `::before` (the button itself is not masked, so its focus outline survives).
- Episode column headers: one decoration each, in the column's `-tint` color: a circle (#1), a portal swirl cut by the top edge (shared) and a wave (#2). Header text is positioned above the decoration.
- Shared client leaves: `CopyLinkButton` (`src/shared/components`, copies `window.location.href`, `role="status"` feedback, clipboard failure shows "Copy failed"; rendered in the episodes header only when both characters are loaded) and `SectionJumpButton` (`src/shared/components`, floating bottom-right under 1024px, z-index 40, keep that corner clear; rendered once in `page.tsx` with `JUMP_SECTIONS`). It cycles Character #1 → #2 → Episodes → #1: an IntersectionObserver over a midline band picks the current section (none yet = #1) and the button names the next one ("Go to Character #2" / "Go to Episodes" / "Go to Character #1"; the name comes from the visible text, no `aria-label`, so label-in-name holds), then scrolls there and focuses its `h2` (`tabIndex={-1}`). Anchors are the stable wrappers in `page.tsx` (`SECTION_IDS` in `src/shared/constants/sections.ts`), outside every Suspense boundary. Fixed 168×48 footprint whatever the label (it must not resize under the thumb): a fixed mono kicker "Go to" over the label, and a disc in the destination's role color (`data-accent`: first / second / shared) with one arrow that rotates for the way back up. Under 1024px `.page` reserves bottom clearance so the button never covers the last rows.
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

Tests are organized by functionality: feature specs live in their feature (`src/features/<feature>/specs/`; the section jump in `src/shared/components/specs/`) and render the page with `renderHome()` (`testing/renderHome.tsx`: real loaders over the fake repository + real client containers); only pure rules, adapters and the repository keep unit tests. Behavior-first (`getByRole`, `userEvent`, `within(section)`), no snapshots, no fixed waits. Mock `next/navigation` with `vi.mock('next/navigation', () => import('@testing/mockNavigation'))` and call `resetNavigationMock()` in `beforeEach`. Only repository tests stub `fetch`; everything else uses `createFakeRepository()` from `testing/fakeRepository.ts` (`testing/`, at the repo root outside `src/`, alias `@testing/*`, is the shared harness every feature uses; API DTO fixtures are in `src/services/fixtures/`; Playwright helpers in `e2e/support/`). Reset the favorites store in `beforeEach` (`resetHome()` also marks the tour completed, so the hint stays out of other specs; the onboarding spec calls `startTour()`). To observe a navigation in flight, render with `wrapper: NavigationGate`, call `holdNavigation()` and interact through `await act(() => userEvent...)` (`testing/navigationGate.tsx`).

## Git

Conventional commits, one per work unit. Never add `Co-Authored-By` or AI attribution. Remote: `origin` (GitHub, public), branch `main`.

## Status (checkpoint)

Plan phases 0–6, UI polish and the audit plan (branch `refactor`) done: 128 unit tests (61 feature specs, one file per functionality inside its feature, plus 67 border unit tests for domain, adapters and repository; coverage is information only, ~95% lines: no global threshold, only a 100% per-file floor for domain and adapters; mutation-checked), 40 E2E passed + 6 skipped (desktop-only/mobile-only), CI workflow, README (CI badge, live demo https://test-front-conexa.vercel.app, "Beyond the brief"), Vercel Speed Insights (`<SpeedInsights />` in `layout.tsx`). The swap button was removed on purpose. The default Rick selection was replaced by the first-visit tour (branch `feat/onboarding-tour`). Pending: a `docs/screenshot.png` captured from the deployed app (placeholder comment in README).
