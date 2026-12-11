# Testing Strategy — Rick & Morty Episodes (Next.js)

How this project proves that the page **really works**. Companion to [`design-patterns.md`](./design-patterns.md) (§10) and [`rendering-strategies.md`](./rendering-strategies.md).

> Golden rule: the evaluation asks *"Are all frontend unit tests written to really test the functionality?"*. A test earns its place only if it **fails when the feature breaks**. Snapshot tests, tests that only check that something "renders", and tests of implementation details do not count. Coverage is a side effect, never the goal.

---

## 1. What the challenge requires (source of every test)

Every test below traces back to one of these requirements:

| # | Requirement | Where it is proven |
|---|---|---|
| R1 | Paginated character list, shown in two sections: **Character #1** and **Character #2** | Pagination, CharacterSection, E2E |
| R2 | Each character is a **Card** showing its **status** and **species** | CharacterCard |
| R3 | **Character #1 - Only Episodes**: episodes where only character #1 appears | `splitEpisodes`, EpisodesSection, E2E |
| R4 | **Character #1 & #2 - Shared Episodes**: episodes where both appear | `splitEpisodes`, EpisodesSection, E2E |
| R5 | **Character #2 - Only Episodes**: episodes where only character #2 appears | `splitEpisodes`, EpisodesSection, E2E |
| R6 | **Validation**: the episode sections are not shown until characters #1 **and** #2 are selected | EpisodesSection, loader, E2E |
| R7 | Extras (favorites, URL state, UI states) must work too, not just exist | Store, FavoriteButton, `useSelectedCharacters`, E2E |

---

## 2. The test pyramid for this app

```
            ┌───────────┐
            │    E2E    │   Playwright: a few full user flows on the real page
            ├───────────┤
            │Integration│   RTL: containers + fake repository
            ├───────────┤
            │   Unit    │   Vitest: domain, adapters, store, presentational
            └───────────┘
```

| Layer | Tool | Tests what | Speed |
|---|---|---|---|
| Unit | Vitest | `splitEpisodes`, adapters, repository, favorites store | ms |
| Component | Vitest + React Testing Library + user-event | Presentational components and client containers | ms |
| Server loaders | Vitest | The functions `page.tsx` calls, with a fake repository | ms |
| E2E | Playwright | The real page in a real browser: selection, gating, the three lists | seconds |

### Why E2E is mandatory here

`page.tsx` is an **async Server Component** (see `rendering-strategies.md` §3). React Testing Library cannot render async Server Components: neither Vitest nor Jest supports them. The Next.js docs recommend E2E tests for them.

So the work is split:
- **Logic** that the Server Component uses (loaders, `splitEpisodes`) → unit tests.
- **UI pieces** it composes (presentational components and client components) → RTL.
- **The page assembled as a whole** → Playwright.

Without E2E, nothing proves that the pieces are wired together correctly.

---

## 3. Tooling

| Package | Purpose |
|---|---|
| `vitest` + `@vitejs/plugin-react` + `vite-tsconfig-paths` | Test runner (faster than Jest, native TS/ESM, same API) |
| `jsdom` | Simulated DOM for component tests |
| `@testing-library/react` | Render components and query them like a user would |
| `@testing-library/user-event` | Real user interactions (click, keyboard, tab) |
| `@testing-library/jest-dom` | Readable matchers: `toBeInTheDocument`, `toHaveAttribute`, `toBeDisabled` |
| `@playwright/test` | E2E in a real browser (Chromium, plus a mobile viewport) |

```bash
npm i -D vitest @vitejs/plugin-react vite-tsconfig-paths jsdom \
  @testing-library/react @testing-library/dom @testing-library/user-event @testing-library/jest-dom \
  @playwright/test
npx playwright install chromium
```

### `vitest.config.mts`

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.*', 'src/app/**', 'src/test/**'],
    },
  },
});
```

### `vitest.setup.ts`

```ts
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
  localStorage.clear();
});
```

### `package.json` scripts

```json
{
  "scripts": {
    "test": "vitest",
    "test:run": "vitest run",
    "test:coverage": "vitest run --coverage",
    "test:e2e": "playwright test",
    "test:all": "vitest run && playwright test"
  }
}
```

---

## 4. Test infrastructure (write once, reuse everywhere)

```
src/test/
  fixtures/
    characters.ts        # domain Character objects (Rick, Morty, Summer...)
    episodes.ts          # domain Episode objects
    dtos.ts              # raw API responses, for adapter/repository tests
  fakeRepository.ts      # in-memory CharacterRepository
  mockNavigation.ts      # next/navigation mock (section 4.3)
e2e/
  episodes.spec.ts
  selection.spec.ts
  favorites.spec.ts
```

### 4.1 Fixtures with intentional overlaps

Design the episode lists so every section has known content:

```ts
// src/test/fixtures/characters.ts
export const rick = buildCharacter({ id: 1, name: 'Rick Sanchez', status: 'Alive', species: 'Human', episodeIds: [1, 2, 3] });
export const morty = buildCharacter({ id: 2, name: 'Morty Smith', status: 'Alive', species: 'Human', episodeIds: [2, 3, 4] });
export const birdperson = buildCharacter({ id: 47, name: 'Birdperson', status: 'Dead', species: 'Alien', episodeIds: [9] });
// rick + morty     → onlyA [1], shared [2, 3], onlyB [4]
// rick + birdperson → shared []  (empty state for the shared section)
```

`buildCharacter` fills in defaults, so each test states only what matters to it.

### 4.2 Fake repository (no `fetch` mocks in component tests)

The repository is injected **by parameter** (`design-patterns.md` §6): loaders receive it as their first argument, and `useFavoriteCharacters` as an optional one. There is no Provider and no `renderWithProviders`.

```ts
// src/test/fakeRepository.ts
export function createFakeRepository(overrides: Partial<CharacterRepository> = {}): CharacterRepository {
  return {
    // 25 fake characters in pages of CHARACTERS_PAGE_SIZE (10): two full pages and a partial one.
    getCharacters: async (page) => ({ items: pageOf(page), page, totalPages: FAKE_TOTAL_PAGES }),
    getCharactersByIds: async (ids) => allCharacters.filter((c) => ids.includes(c.id)),
    getEpisodesByIds: async (ids) => allEpisodes.filter((e) => ids.includes(e.id)),
    ...overrides,
  };
}
```

To test the error state, override one method:

```ts
createFakeRepository({ getEpisodesByIds: () => Promise.reject(new Error('boom')) });
```

### 4.3 Mocking `next/navigation` (URL state)

Client components use `useRouter` and `useSearchParams`. In jsdom there is no Next router, so mock it once and assert on the URL that gets **pushed**: that is the observable behavior.

```ts
const push = vi.fn();
let params = new URLSearchParams('');

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: push }),
  useSearchParams: () => params,
  usePathname: () => '/',
}));
```

---

## 5. Test catalog

Each line is one `it(...)`. The name describes the behavior, in English, from the user's or caller's point of view.

### 5.1 `splitEpisodes` — the core rule (R3, R4, R5)

`src/features/episodes/domain/splitEpisodes.test.ts`

- [ ] splits partial overlap into onlyA, shared and onlyB
- [ ] returns everything as shared when both characters have the same episodes
- [ ] returns empty shared when the characters never meet
- [ ] handles an empty list on one side
- [ ] handles both lists empty
- [ ] returns all episodes as shared and none as "only" when the same character is on both sides
- [ ] ignores duplicated ids in the input
- [ ] keeps the results sorted by episode id (stable output for the UI)
- [ ] **property check**: for random inputs, `onlyA ∪ shared ∪ onlyB` equals `A ∪ B`, and the three sets never intersect

The last test proves the rule as a whole, not only the examples someone thought of.

```ts
it('splits partial overlap into onlyA, shared and onlyB', () => {
  expect(splitEpisodes([1, 2, 3], [2, 3, 4])).toEqual({
    onlyA: [1],
    shared: [2, 3],
    onlyB: [4],
  });
});
```

### 5.2 Adapters (`toCharacter`, `toEpisode`)

`src/services/adapters/*.test.ts`

- [ ] maps a raw character DTO to the domain `Character`
- [ ] extracts episode ids from the episode URLs (`.../episode/28` → `28`)
- [ ] keeps `status: 'unknown'` as a valid status (not empty, not `undefined`)
- [ ] maps a raw episode DTO, including the code (`S01E01`) and the air date
- [ ] never leaks raw API fields into the domain object

### 5.3 Repository

`src/services/rickAndMortyRepository.test.ts`. Here, and only here, stub `fetch` (`vi.stubGlobal('fetch', ...)`): the repository is the one place that knows HTTP.

- [ ] maps app page N (10 characters) to half of API page `ceil(N/2)` (20 characters) and returns a domain `Paginated<Character>`
- [ ] counts `totalPages` from `info.count` in pages of 10; returns the partial last page, and an empty page for a half past the end
- [ ] returns an empty page with the real total for a page out of range (API 404)
- [ ] fetches several characters in **one** request: `/character/1,3`
- [ ] fetches several episodes in **one** request: `/episode/1,2,3`
- [ ] handles the single-item case for characters and episodes (the API returns an object, not an array)
- [ ] does not call the API when the id list is empty
- [ ] throws a descriptive error on a non-OK response (404 / 500)
- [ ] sets an explicit cache policy (`next: { revalidate }`) on every call

### 5.4 `CharacterCard` (R2)

- [ ] shows the character name, image (with `alt` text), **status** and **species**
- [ ] shows a status badge that differs for Alive, Dead and unknown (assert on text or `data-status`, not on CSS classes)
- [ ] calls `onSelect` with the character when clicked
- [ ] can be selected with the keyboard (Tab + Enter/Space)
- [ ] reflects the selected state with `aria-pressed="true"`
- [ ] is disabled and explains why when the character is already selected on the other side

```tsx
it('calls onSelect when the user clicks the card', async () => {
  const onSelect = vi.fn();
  render(<CharacterCard character={rick} selected={false} onSelect={onSelect} />);

  await userEvent.click(screen.getByRole('button', { name: /rick sanchez/i }));

  expect(onSelect).toHaveBeenCalledWith(rick);
});
```

### 5.5 `Pagination` (R1)

- [ ] shows the current page and the total ("Page 2 of 42")
- [ ] calls `onPageChange(page + 1)` on Next and `onPageChange(page - 1)` on Previous
- [ ] disables Previous on the first page and Next on the last page
- [ ] each section paginates independently (changing #1 does not change #2)

### 5.6 `CharacterSection` (client container, R1) and `loadCharacterPage`

`CharacterSection` receives the loader result as a prop (`LoadResult<Paginated<Character>>`), so every state is tested by passing a different prop. The skeleton itself is the Suspense fallback and is proven by E2E, not here.

- [ ] renders the title "Character #1" / "Character #2"
- [ ] renders one card per character of the current page
- [ ] selecting a card pushes `?c1=<id>` and **keeps** the other params (`c2`, `p1`, `p2`)
- [ ] going to the next page pushes `?p1=2` without losing the selection
- [ ] with `status: 'error'`, shows the message and a **Retry** button that calls `router.refresh()`
- [ ] with an empty page, shows the empty state

**Loader** (`loadCharacterPage(repository, page)`):
- [ ] returns `status: 'ready'` with the requested page
- [ ] returns `status: 'error'` (does not throw) when the repository fails

### 5.7 `EpisodesSection` and the loader (R3–R6, the heart of the challenge)

Test the server loader (the function `page.tsx` calls) and the presentational output separately.

**Loader** (`loadEpisodesView(repository, c1, c2)`):
- [ ] returns `{ status: 'missing', missing: ['c1', 'c2'] }` when no character is selected
- [ ] returns `missing: ['c2']` when only #1 is selected, and the other way around
- [ ] **does not call** `getEpisodesByIds` until both characters are selected (spy on the fake repository)
- [ ] resolves both characters with one `getCharactersByIds` call (they may not be on the current page)
- [ ] requests the union of both characters' episodes in a single call
- [ ] returns `status: 'ready'` with the three lists split correctly for rick + morty
- [ ] returns `status: 'error'` (does not throw) when the repository fails

**Component**:
- [ ] does not show any episode list when a character is missing, and the empty state says **which** one ("Select a character in Character #2")
- [ ] shows the three sections with their exact titles when both are selected
- [ ] "Character #1 - Only Episodes" shows exactly episode 1
- [ ] "Character #1 & Character #2 - Shared Episodes" shows exactly episodes 2 and 3
- [ ] "Character #2 - Only Episodes" shows exactly episode 4
- [ ] shows a per-section empty state when a list is empty (rick + birdperson → no shared episodes)
- [ ] each episode item shows its name, code and air date

Scope the assertions to each section with `within`, otherwise an episode in the wrong list still passes:

```tsx
const shared = screen.getByRole('region', { name: /shared episodes/i });
expect(within(shared).getAllByRole('listitem')).toHaveLength(2);
expect(within(shared).getByText(/S01E02/)).toBeInTheDocument();
```

(Each section needs `<section aria-labelledby=...>` for `getByRole('region')` to work. That is also an accessibility win.)

### 5.8 `parseSelection` and `useSelectedCharacters` (URL state)

**`parseSelection`** (pure, used by `page.tsx` and the hook):
- [ ] reads `c1`, `c2`, `p1`, `p2` from the search params
- [ ] ignores invalid values (`?c1=abc`, `?c1=-3`, `?c1=0`) instead of crashing
- [ ] falls back to page 1 when `p1`/`p2` is missing or invalid

**`useSelectedCharacters`**:
- [ ] `select(1, id)` writes `c1` and keeps the rest of the params
- [ ] prevents selecting the same character on both sides

### 5.9 Favorites (R7)

**Store** (`useFavoritesStore`). Reset the state in `beforeEach`, otherwise tests leak into each other:

```ts
beforeEach(() => useFavoritesStore.setState({ characterIds: [] }));
```

- [ ] `toggle` adds an id that is not a favorite yet
- [ ] `toggle` removes an id that is already a favorite
- [ ] `isFavorite` reflects the current state
- [ ] persists to localStorage under the key `rm-favorites-v1`
- [ ] `migrate` turns an older persisted schema into the current one

**`FavoriteButton`**:
- [ ] click calls `onToggle`
- [ ] `aria-pressed` and the accessible name ("Add Rick Sanchez to favorites" / "Remove ...") reflect the state

**`FavoritesPanel`** (rendered with the fake repository passed to `useFavoriteCharacters`):
- [ ] lists the favorite characters, resolved from their stored IDs
- [ ] "Use as Character #1" pushes `?c1=<id>`
- [ ] renders nothing from localStorage before hydration (no hydration mismatch)

### 5.10 Shared UI states

- [ ] `ErrorState` calls `onRetry` when Retry is clicked
- [ ] `EmptyState` renders the message it receives

---

## 6. E2E with Playwright (the real page)

These are the tests that answer *"does the page really work?"*. They run against `next build && next start`, the same build that gets deployed.

### `playwright.config.ts`

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:3000', trace: 'on-first-retry' },
  webServer: {
    command: 'npm run build && npm run start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
```

### Real data

The API calls happen **on the server** (SSR). `page.route()` only intercepts browser requests, so it **cannot** mock them. The E2E suite uses the real API, whose data is static. These pairs were checked against the API:

| Pair | Only #1 | Shared | Only #2 |
|---|---|---|---|
| Rick Sanchez (1) + Summer Smith (3) | 9 | 42 | 0 |
| Rick Sanchez (1) + Morty Smith (2) | 0 | 51 | 0 |

Rick + Summer covers a non-empty "only" list, a non-empty shared list, and an empty list, all in one flow.

### Scenarios

- [ ] **Validation (R6)**: on first load, no episode list is visible, and a message asks to select both characters
- [ ] selecting only Character #1 still shows no lists and asks for Character #2
- [ ] **Happy path (R3–R5)**: select Rick in #1 and Summer in #2 → the sections show 9, 42 and 0 episodes, and the empty one shows its empty message
- [ ] the selected cards are marked as selected (`aria-pressed="true"`)
- [ ] **Pagination (R1)**: Next in Character #1 shows other characters, and Character #2 does not change
- [ ] the selection survives pagination
- [ ] **Shareable URL**: opening `/?c1=1&c2=3` directly renders the three lists with no clicks
- [ ] the browser Back button restores the previous selection
- [ ] **Favorites**: mark a favorite, reload, and it is still there; use it as Character #2
- [ ] **Mobile**: the sections stack and the flow works the same
- [ ] **Accessibility**: `@axe-core/playwright` reports no serious violations on the main page

```ts
test('shows the three episode lists only after both characters are selected', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('region', { name: /shared episodes/i })).toHaveCount(0);

  await page.getByRole('region', { name: 'Character #1' })
    .getByRole('button', { name: /rick sanchez/i }).click();
  await expect(page.getByText(/select a character in character #2/i)).toBeVisible();

  await page.getByRole('region', { name: 'Character #2' })
    .getByRole('button', { name: /summer smith/i }).click();

  await expect(page.getByRole('region', { name: /character #1 - only episodes/i })
    .getByRole('listitem')).toHaveCount(9);
  await expect(page.getByRole('region', { name: /shared episodes/i })
    .getByRole('listitem')).toHaveCount(42);
  await expect(page.getByRole('region', { name: /character #2 - only episodes/i })
    .getByText(/no episodes/i)).toBeVisible();
});
```

---

## 7. Rules

**Do:**
- Query like a user: `getByRole` > `getByLabelText` > `getByText`. Use `getByTestId` only as a last resort.
- Interact with `userEvent` (not `fireEvent`), and `await` every call.
- Use `findBy*` for content that appears asynchronously. Never use `setTimeout` or fixed waits.
- Use one behavior per `it`, with Arrange / Act / Assert visible in the code.
- Scope assertions with `within(section)` when the same text can appear in several places.
- Before trusting a new test, **break the feature on purpose** and check that the test fails.

**Don't:**
- Snapshot tests: they pass while the feature is broken and fail when the markup changes.
- Assertions on CSS classes, internal state, hook internals, or how many times a component rendered.
- Mocking your own modules (`vi.mock('../splitEpisodes')`): you would be testing the mock.
- Calling the real API in unit or component tests.
- Tests that depend on the order they run in (shared store, localStorage, or mocks without a reset).
- `it('renders correctly')` with no assertion about behavior.

---

## 8. Coverage

Coverage is a signal, not a target. Reference thresholds:

| Area | Minimum |
|---|---|
| `features/*/domain`, `services/adapters` | 100% branches |
| `features/*/components`, `features/*/containers`, stores | 80% |
| `app/` (Server Components) | Not measured: covered by E2E |

A file with high coverage but no assertions about behavior still fails the golden rule.

---

## 9. CI (GitHub Actions)

`.github/workflows/test.yml` runs on every push and pull request:

1. `npm ci`
2. `npm run lint` and `tsc --noEmit`
3. `npm run test:coverage`
4. `npx playwright install --with-deps chromium`, then `npm run test:e2e`
5. Upload the Playwright report as an artifact when a test fails

Add the CI status badge to the README: reviewers see that the tests pass without cloning the repo.

---

## 10. Checklist

Build the suites in the priority order of `design-patterns.md` §12: unit and component tests (P1) first, then E2E desktop and CI (P2), then the mobile project, axe, and the property check (P3).

- [ ] Every requirement R1–R7 has at least one test that fails if it breaks
- [ ] `splitEpisodes` is covered by examples **and** the property check
- [ ] The R6 validation is proven at three levels: loader, component, E2E
- [ ] Component tests use the fake repository, and only the repository tests stub `fetch`
- [ ] E2E runs against a production build, on desktop and mobile
- [ ] No snapshots, no fixed waits, no tests that depend on order
- [ ] CI is green and the README shows the badge and how to run each suite
