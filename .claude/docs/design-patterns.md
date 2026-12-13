# Design Patterns — Rick & Morty Episodes (Next.js)

Mandatory architecture and design-pattern rules for this project. Every component, hook, loader, and service MUST follow them. Each pattern exists to score on a specific evaluation criterion: **Functionality, Code Quality, UI/UX, Creativity, Testing**.

Companion docs: [`rendering-strategies.md`](./rendering-strategies.md) (where data is fetched and why) and [`testing-strategy.md`](./testing-strategy.md) (how it is proven). The three files describe **one** approach: server-rendered page, data loaded by server loaders, interaction in small client components.

> Golden rule: use a pattern only when it solves a real problem here. No Redux, no Singleton/Factory "just to have patterns". Zustand is allowed ONLY for user-owned client state (favorites — section 8, and whether the first-visit tour is done), never for navigable state. Over-engineering lowers the Code Quality score.

---

## 0. Stack decisions

| Decision | Choice | Why |
|---|---|---|
| Framework | Next.js (latest stable, App Router), TypeScript strict | The position asks for Next.js |
| API | REST (`https://rickandmortyapi.com/api`) | Batch endpoints (`/character/1,2`, `/episode/1,2,3`) solve every need in one request each; GraphQL adds a client for no gain |
| Caching | `fetch` with `next: { revalidate }` | Works with or without `cacheComponents`; `cacheComponents` / `"use cache"` stays **off** (see `rendering-strategies.md` §3) |
| Styling | CSS Modules + the Pastel Ops tokens ([`pastel-ops-ui` skill](../skills/pastel-ops-ui/SKILL.md)) | Zero runtime, tokens as CSS variables |
| Client state | URL (selection, pages) + Zustand (favorites, tour done) | Section 7 and 8 |

---

## 1. Folder structure — Feature-based (Screaming Architecture)

The folders must say what the app does, not which framework it uses.

```
src/
  app/
    page.tsx                 # Server Component: reads searchParams, composes features
    layout.tsx
    error.tsx                # last-resort boundary for unexpected errors
  features/
    characters/
      components/            # CharacterCard, CharacterList, Pagination (presentational)
      containers/            # CharacterSection (client), CharacterColumn (server)
      loaders/               # loadCharacterPage(repository, page)
      index.ts               # public API of the feature
    episodes/
      components/            # EpisodeList, EpisodeItem, EpisodesSection (presentational)
      containers/            # EpisodesColumn (server)
      loaders/               # loadEpisodesView(repository, c1, c2)
      domain/
        splitEpisodes.ts     # pure business logic
        splitEpisodes.test.ts
      index.ts
    selection/
      hooks/                 # useSelectedCharacters (URL state)
      domain/                # parseSelection (pure: searchParams → valid ids/pages)
      index.ts
    onboarding/
      domain/                # tourStep, hintTargetId (pure)
      store/                 # useOnboardingStore (Zustand + persist, `completed` only)
      hooks/                 # useTourHint (does this column suggest a card?)
      containers/            # TourGuide (client, no UI: scrolls after each pick)
      index.ts
    favorites/
      store/                 # useFavoritesStore (Zustand + persist)
      hooks/                 # useFavoriteCharacters (client fetch of favorite details)
      components/            # FavoriteButton, FavoritesList (presentational)
      containers/            # FavoritesPanel (client)
      index.ts
  services/
    characterRepository.ts   # CharacterRepository interface
    rickAndMortyRepository.ts # REST implementation
    repository.ts            # composition root: exports the production instance
    adapters/                # toCharacter, toEpisode
  shared/
    components/              # Skeleton, EmptyState, ErrorState, StatusBadge
    hooks/                   # useHydrated (SSR hydration guard)
    types/                   # Character, Episode, Paginated<T>, LoadResult<T>
```

Rules:
- A feature imports another feature **only through its `index.ts`** (its public API), never its internals. Example: `favorites` imports `useSelectedCharacters` from `@/features/selection`.
- Code used by several features with no owner goes in `shared/`.
- `app/` only composes features. No business logic lives there.

---

## 2. Repository + Adapter (Hexagonal "light")

**Problem:** the test says REST or GraphQL is "indifferent". The UI must not depend on that choice.

- `services/rickAndMortyRepository.ts` is the ONLY place that knows the API URL and response shape.
- Everything depends on the interface, not on the implementation:

```ts
export interface CharacterRepository {
  getCharacters(page: number): Promise<Paginated<Character>>;
  getCharactersByIds(ids: number[]): Promise<Character[]>;
  getEpisodesByIds(ids: number[]): Promise<Episode[]>;
}
```

- `getCharacters` returns pages of `CHARACTERS_PAGE_SIZE` (10, exported next to the port), the same on every device so `?p1&p2` mean the same everywhere. The API serves 20 per page: the REST implementation maps app page N to half of API page `ceil(N/2)` and counts `totalPages` from `info.count`. Both halves hit the same cached URL, so no extra requests.
- `getCharactersByIds` is required: a selected character may not be on the page currently shown, and the favorites panel needs details for stored IDs.
- Adapters (`toCharacter`, `toEpisode`) map raw API DTOs to domain types. Components never see raw API data.
- Extract episode IDs from the character's episode URLs inside the adapter.
- Batch requests: `/character/1,2` and `/episode/1,2,3`, ONE request each. Handle the single-item case (the API returns an object, not an array). An empty ID list returns `[]` without calling the API.
- `services/repository.ts` is the **composition root**: the only file that instantiates the real repository.

**Criterion:** Code Quality (scalable, decoupled).

---

## 3. Container / Presentational

**Problem:** mixing fetching and markup makes components hard to test and reuse.

- **Presentational** (`components/`): pure UI. Data and callbacks come only through props. No fetch, no store, no router.
  - `CharacterCard` (image, name, status, species, selected/disabled state, favorite slot)
  - `CharacterList`, `Pagination`, `EpisodeList`, `EpisodeItem`, `EpisodesSection`, `FavoriteButton`, `FavoritesList`
- **Containers** (`containers/`) come in two kinds:
  - **Server containers** (async Server Components): call a loader with the repository and pass the result down. `CharacterColumn`, `EpisodesColumn`.
  - **Client containers** (`"use client"`): own interaction state (URL, store, transitions) and pass props down. `CharacterSection`, `FavoritesPanel`.

```
page.tsx (server)
  └─ <Suspense> CharacterColumn (server)   → loadCharacterPage(repository, p1)
       └─ CharacterSection (client)        → useSelectedCharacters, useTransition, favorites store
            └─ CharacterList / CharacterCard / Pagination (presentational)
  └─ <Suspense> EpisodesColumn (server)    → loadEpisodesView(repository, c1, c2)
       └─ EpisodesSection (presentational)
  └─ FavoritesPanel (client)               → favorites store + useFavoriteCharacters
```

**Criterion:** Code Quality + Testing (presentational components are tested without mocks).

---

## 4. Loaders (server) and hooks (client)

Server data is read by **loaders**: plain async functions called by server containers. Client hooks exist only for browser-owned state.

| Function | Runs on | Responsibility |
|---|---|---|
| `loadCharacterPage(repository, page)` | Server | One page of characters as a `LoadResult<Paginated<Character>>` |
| `loadEpisodesView(repository, c1, c2)` | Server | Gating + the three episode lists (section 7) |
| `useSelectedCharacters()` | Client | Read/write `c1`, `c2`, `p1`, `p2` in the URL |
| `useFavoriteCharacters(ids, repository?)` | Client | Details of favorite IDs (the only client-side fetch, because favorites live in localStorage) |

Loaders never throw for expected API failures; they return a discriminated union so each section can render its own error state:

```ts
type LoadResult<T> =
  | { status: 'ready'; data: T }
  | { status: 'error'; message: string };
```

**Criterion:** Code Quality.

---

## 5. Pure domain logic

The core rule of the test MUST be a pure function with no React or API dependency:

```ts
export function splitEpisodes(
  episodesA: number[],
  episodesB: number[],
): { onlyA: number[]; shared: number[]; onlyB: number[] }
```

- Use `Set` for O(n) intersection and difference.
- Deduplicate input and return each list sorted by ID (stable output).
- Fully unit tested (`testing-strategy.md` §5.1).

**Criterion:** Functionality + Testing.

---

## 6. Dependency injection by parameter

**Problem:** tests must use an in-memory repository without mocking `fetch`.

- Loaders receive the repository as their **first parameter**. Server containers pass the production instance from `services/repository.ts`.
- The one client hook that fetches (`useFavoriteCharacters`) takes the repository as an optional parameter that defaults to the production instance.
- Tests pass `createFakeRepository()` directly. No React Context and no Provider: a Context cannot reach Server Components, and a parameter is simpler.

**Criterion:** Testing + Code Quality.

---

## 7. State in the URL (navigable state)

The selection and pagination live in search params:

```
/?c1=1&c2=2&p1=3&p2=1
```

- Shareable results, and the browser back button works.
- Selection and pagination MUST NOT live in Zustand: the URL is their single source of truth. The only exception is transient: `selection/store/pendingNavigation.ts` (a plain external store, never persisted) holds the query of the navigation in flight so every client container shows it at once; it clears itself when that navigation ends.
- `parseSelection` (pure) validates the params: non-numeric, negative, or zero values are ignored; a page out of range falls back to 1.
- **Gating is decided on the server.** `loadEpisodesView` returns a guarded state machine:

```ts
type EpisodesView =
  | { status: 'missing'; missing: Array<'c1' | 'c2'> }
  | { status: 'error'; message: string }
  | { status: 'ready'; onlyA: Episode[]; shared: Episode[]; onlyB: Episode[]; characters: [Character, Character] };
```

  It does not call the repository for episodes until both characters are selected. With `missing`, `EpisodesSection` renders an `EmptyState` saying which character is missing.
- **Same character on both sides is prevented**: the card already selected on the other side is disabled and says why ("Already selected as Character #1"). `useSelectedCharacters` also refuses that selection.

**Criterion:** Functionality + Creativity.

---

## 8. Favorites store with Zustand

**Problem:** favorites are a user-owned preference. They must survive reloads, are not part of the shareable URL, and are read from several places in the UI. That is where a store earns its place.

### State ownership rule

| State | Owner |
|---|---|
| Selected characters, pagination | URL (section 7) |
| Server data (characters, episodes) | Repository + loaders (sections 2 and 4) |
| Favorites | Zustand + `persist` (localStorage) |
| First-visit tour done | Zustand + `persist` (`rm-onboarding-v1`, a boolean; the step itself is derived from the URL selection) |

Never duplicate server data inside the store: it keeps **IDs only**, and `useFavoriteCharacters` resolves details through the repository (`/character/1,2,3`, one request).

### 8.1 Favorites store

```ts
interface FavoritesState {
  characterIds: number[];
  toggle(id: number): void;
  isFavorite(id: number): boolean;
}
```

- `FavoriteButton` on each `CharacterCard` (presentational; receives `isFavorite` and `onToggle` via props).
- `FavoritesPanel` gives quick access to favorites and lets the user select one as Character #1 or #2.

### 8.2 Rules for the store

- Use the `persist` middleware with a **versioned key** (`rm-favorites-v1`) and a `migrate` function, so the schema can evolve.
- **SSR hydration:** use `skipHydration: true` and call `rehydrate()` in an effect, exposed through `shared/hooks/useHydrated`. Before hydration, favorite UI renders its empty/neutral state, so server and client HTML match.
- Components consume the store through **selectors** (`useFavoritesStore(s => s.characterIds)`) to avoid unnecessary re-renders.
- Presentational components never import the store; client containers do and pass props down.

**Criterion:** Creativity + Code Quality + Testing.

---

## 9. Explicit UI states (UI/UX)

Every async section handles 4 states: `loading` → `error` → `empty` → `ready`.

| State | How |
|---|---|
| `loading` | One `<Suspense>` per section with a skeleton fallback (not a bare spinner). No route-level `loading.tsx`: it would block all sections behind one fallback. |
| `error` | The loader returns `status: 'error'`; the section renders `ErrorState` with a **Retry** button that calls `router.refresh()` (failed fetches are not cached, so the retry hits the API again). `app/error.tsx` only catches unexpected crashes. |
| `empty` | Guidance text ("Select a character in Character #2", "No shared episodes"). |
| `ready` | The content. During navigation, `useTransition` dims the section instead of showing skeletons again. |

- Status badge (`StatusBadge`), using the Pastel Ops palette: Alive = mint, Dead = danger, unknown = `--po-line`. Exposed as text and `data-status`, never by color alone.
- Responsive layout: two columns on desktop, stacked on mobile.
- Accessible: semantic HTML, `button` for selectable cards, `aria-pressed` for selected, `<section aria-labelledby>` for every section, visible focus.

**Optional (only if time allows):** Compound Components for `CharacterList` (`<CharacterList.Grid/>`, `<CharacterList.Pagination/>`).

**Criterion:** UI/UX.

---

## 10. Testing

The full strategy, tooling, and test catalog live in [`testing-strategy.md`](./testing-strategy.md). Non-negotiable rules:

- Loaders and domain functions are unit tested with the fake repository.
- Presentational and client components are tested with React Testing Library from the user's perspective.
- Only the repository tests stub `fetch`.
- The assembled page (an async Server Component) is proven by Playwright E2E.

**Criterion:** Testing.

---

## 11. Explicitly forbidden

- Redux, or any store for selection/pagination (that state belongs to the URL).
- Server data (character/episode details) copied into Zustand stores.
- Business rules written inside store actions or components instead of pure domain functions.
- Fetching inside presentational components.
- Raw API types used outside `services/`.
- Importing another feature's internals (use its `index.ts`).
- React Context for dependency injection (use parameters, section 6).
- Design patterns added without a concrete problem to solve.
- `any` types.

---

## 12. Scope priority (4-hour budget)

The challenge expects about 4 hours. Build in this order and never start a tier before the previous one works end to end.

| Tier | Content |
|---|---|
| **P0 — Required** | Public repo; paginated Character #1/#2 lists with cards (status + species); the three episode sections; server-side gating; URL state; 4 UI states; responsive; Pastel Ops styling |
| **P1 — High value** | Unit tests (`splitEpisodes`, adapters, repository, loaders) and component tests; Vercel deploy; README explaining the decisions |
| **P2 — Differentiators** | Favorites (store + panel); Playwright E2E (desktop); CI with badge |
| **P3 — Polish** | Mobile E2E project, axe accessibility check, `splitEpisodes` property test, Compound Components |

## 13. Deliverables checklist

- [ ] Public repository
- [ ] Deployed on Vercel (free)
- [ ] Tests passing
- [ ] README explaining **why** each pattern was chosen (link to this file and its companions)
