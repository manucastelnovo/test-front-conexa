# Testing Strategy — Rick & Morty Episodes (Next.js)

How this project proves that the page **really works**. Companion to [`design-patterns.md`](./design-patterns.md) (§10) and [`rendering-strategies.md`](./rendering-strategies.md).

> Golden rule: the evaluation asks *"Are all frontend unit tests written to really test the functionality?"*. A test earns its place only if it **fails when the feature breaks**. Snapshot tests, tests that only check that something "renders", and tests of implementation details do not count. Coverage is a side effect, never the goal.

---

## 1. What the challenge requires (source of every test)

Every test below traces back to one of these requirements:

| # | Requirement | Where it is proven |
|---|---|---|
| R1 | Paginated character list, shown in two sections: **Character #1** and **Character #2** | `specs/character-list`, `specs/selection`, E2E |
| R2 | Each character is a **Card** showing its **status** and **species** | `specs/character-card`, `toCharacter` |
| R3 | **Character #1 - Only Episodes**: episodes where only character #1 appears | `splitEpisodes`, `specs/episode-comparison`, E2E |
| R4 | **Character #1 & #2 - Shared Episodes**: episodes where both appear | `splitEpisodes`, `specs/episode-comparison`, E2E |
| R5 | **Character #2 - Only Episodes**: episodes where only character #2 appears | `splitEpisodes`, `specs/episode-comparison`, E2E |
| R6 | **Validation**: the episode sections are not shown until characters #1 **and** #2 are selected | `specs/episodes-validation`, E2E |
| R7 | Extras (favorites, URL state, sharing, section jump) must work too, not just exist | `specs/favorites`, `specs/sharing`, `specs/section-jump`, E2E |

---

## 2. The test pyramid for this app

```
            ┌───────────────┐
            │      E2E      │   Playwright: a few full user flows on the real page
            ├───────────────┤
            │ Feature specs │   RTL: real loaders + real client UI over the fake repository
            ├───────────────┤
            │ Border units  │   Vitest: pure rules, API adapters, repository
            └───────────────┘
```

The suite is organized **by functionality** (what a user does), not by technical layer: there is no test per hook, component or loader. A feature spec exercises the loader, the containers, the presentational components, the hooks and the stores together, the way the page wires them, and asserts what is on screen (and the pushed URL when the URL is the outcome).

| Layer | Tool | Tests what | Speed |
|---|---|---|---|
| Border units | Vitest | `splitEpisodes`, `parseSelection`, `tourStep`, adapters, repository (the only place that stubs `fetch`) | ms |
| Feature specs (`src/features/*/specs/`) | Vitest + React Testing Library + user-event | One file per functionality: the home page assembled by `renderHome` (real loaders over the fake repository, real client containers) | ms |
| E2E | Playwright | The real page in a real browser: selection, gating, the three lists | seconds |

### Why E2E is mandatory here

`page.tsx` is an **async Server Component** (see `rendering-strategies.md` §3). React Testing Library cannot render async Server Components: neither Vitest nor Jest supports them. The Next.js docs recommend E2E tests for them.

So the work is split:
- **Pure rules and API mapping** (`splitEpisodes`, `parseSelection`, adapters, repository) → border unit tests.
- **What `page.tsx` does, minus the server component itself** → feature specs: `src/test-utils/renderHome.tsx` parses the URL, runs the real loaders with the fake repository and renders the real client containers in the page's layout (episodes keyed by the pair, section anchors). `serverRender()` / `followNavigation()` re-run the loaders after a navigation, like the server does.
- **The page assembled as a whole, in a real browser** → Playwright.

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
      exclude: ['src/**/*.test.*', 'src/app/**', 'src/test-utils/**', 'src/services/fixtures/**'],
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
src/test-utils/           # shared harness: used by the specs of every feature, owned by none
  fixtures/
    characters.ts        # domain Character objects (Rick, Morty, Summer...)
    episodes.ts          # domain Episode objects
  fakeRepository.ts      # in-memory CharacterRepository
  mockNavigation.ts      # next/navigation mock (section 4.3)
  navigationGate.tsx     # keeps a navigation in flight (NavigationGate + holdNavigation)
  renderHome.tsx         # feature-spec harness: real loaders + real client UI (renderHome, resetHome)
src/services/fixtures/
  dtos.ts                # raw API responses, for adapter/repository tests
src/features/<feature>/specs/   # the feature specs of that feature (section 5)
src/shared/components/specs/    # specs of shared leaves (section jump)
e2e/                     # Playwright, one file per user journey
  support/helpers.ts     # shared selectors and steps
  selection.spec.ts
  episodes.spec.ts
  favorites.spec.ts
  ...
```

### 4.1 Fixtures with intentional overlaps

Design the episode lists so every section has known content:

```ts
// src/test-utils/fixtures/characters.ts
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
// src/test-utils/fakeRepository.ts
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

Each line is one `it(...)`, named after what the user sees. Related assertions are folded into one test instead of one test per assertion.

### 5.1 Border units (kept as unit tests)

- `src/features/episodes/domain/splitEpisodes.test.ts`: examples for every overlap shape, deduplication, sorting, and a **property check** (`onlyA ∪ shared ∪ onlyB = A ∪ B`, never intersecting).
- `src/features/selection/domain/parseSelection.test.ts`: URL validation.
- `src/features/onboarding/domain/tourStep.test.ts`: tour step from the selection, forward/backward steps, the suggested card of a column.
- `src/services/adapters/toCharacter.test.ts`, `toEpisode.test.ts`: API mapping (unknown statuses become `unknown`, episode ids from URLs).
- `src/services/rickAndMortyRepository.test.ts`: page mapping (app page of 10 → half an API page of 20), batch requests, single-item responses, errors, cache policy. The only file that stubs `fetch`.

### 5.2 Feature specs (`src/features/*/specs/`)

Every spec mocks `next/navigation` with `@/test-utils/mockNavigation`, calls `resetHome()` in `beforeEach` (navigation mock, favorites store and cache, and the tour marked completed) and renders the page with `renderHome('<query>', { repository?, gate?, jump? })`.

**`character-list.test.tsx`: Paginated character list: Character #1 and Character #2**
- shows each column with 10 cards and its page count, Previous disabled on the first page
- Next and Previous change only their own column and keep the selection
- disables Next on the last page, which holds the remaining cards
- shows the empty state and a way back to the first page for an out-of-range page
- shows the API error with a Retry that reloads the page data
- marks only the paging column busy until the new page arrives
- after a page change: brings the column top back into view when it had scrolled away, and not on first render; jumps without animation under reduced motion; stays put when the column top is still in view

**`character-card.test.tsx`: Character card: status and species**
- shows the name with its status and species, whatever the status
- shows a status the API does not document as unknown (through `toCharacter`)
- can be picked with the keyboard

**`selection.test.tsx`: Selecting Character #1 and Character #2**
- a bare entry opens with nothing selected
- a click selects a character and a second click deselects it, back to a bare `/`
- a pick keeps the rest of the URL, and a pick on another page is named by its id
- the same character cannot be on both sides (disabled card, "Already selected as Character #N")
- the selection itself refuses a character already on the other side, behind the disabled card (the one hook-level check: no click can reach this guard)
- a pick shows at once in both columns, without dimming either one
- a pick goes back to the URL selection if the navigation never lands
- quick picks in both columns add up into one URL
- invalid URL params fall back to a usable page instead of breaking it

**`episodes-validation.test.tsx`: Validation: episodes are shown only with Character #1 and Character #2 selected**
- with nothing selected, asks for both characters and requests no episodes (spies on the fake repository)
- with only one selected, says which one is missing and requests no episodes (both sides)
- treats the same character on both sides as Character #2 missing
- shows the episode lists as soon as the missing character is picked

**`episode-comparison.test.tsx`: Episode comparison: Character #1 only, shared, Character #2 only**
- lists exactly the episodes of each section, with its count, for Rick and Morty (scoped with `within(region)`)
- shows who is being compared, #1 versus #2
- shows the empty message of a section with no episodes (three pairs, one per section)
- follows the URL order: swapping the characters swaps the "only" sections
- shows the loading state instead of the old result while the pair changes, then the new one (a page change keeps the result)
- brings the result back if the new pair never lands
- shows the request failure with a Retry that reloads the comparison
- offers "Clear selection" for a character that does not exist, which removes it from the URL

**`favorites.test.tsx`: Favorites (beyond the brief)**
- the star adds and removes a favorite without selecting the character
- keeps the favorites after a reload (`rm-favorites-v1`, store rehydrated, details resolved again)
- lists the newest first, and a favorite can be used as Character #1 or #2 (pressed slot, other side disabled, pressed slot clears, Escape closes)
- removes a favorite from the deck
- shows a load failure with a Retry that tries again
- renders nothing from localStorage before hydration, only a placeholder

**`sharing.test.tsx`: Sharing a matchup (beyond the brief)**
- offers Copy link only once both characters are loaded
- copies the current URL and announces it
- says "Copy failed" when the clipboard rejects the copy / when there is no clipboard
- names the pair in the link preview and points to its own image (`loadMatchupMetadata`, `matchupImagePath`)
- falls back to the generic preview card when #2 is missing / both sides are the same / a character does not exist / the API fails

**`section-jump.test.tsx`: Mobile section jump (beyond the brief)**
- cycles Character #2 → Episodes → Character #1, scrolling there and focusing the section title (and keeps its target in a gap between sections)
- jumps without animation when the user prefers reduced motion

**`onboarding.test.tsx`: First-visit tour (beyond the brief)**
- suggests Rick Sanchez in Character #1 on a first visit, and only there (visible label, accessible description, name unchanged)
- moves the hint to the first card Character #2 can take, then scrolls to the episodes on the click and ends for good (`rm-onboarding-v1`)
- moves the hint back without scrolling when Character #1 is deselected
- on a stacked layout, brings Character #2 into view after picking Character #1, without moving focus
- scrolls without animation under reduced motion
- a shared link with a full pair never shows the hint or scrolls, and ends the tour
- no hint once the tour was completed

Dropped on purpose: purely visual assertions (deck layer tones), internal mechanics (observer disconnect on unmount, the store without `window`, stale-response races) and wrapper-only components (`AppHeader`, `PageIntro`).

### 5.3 Mutation checks

Before trusting the suite, production code was broken on purpose and at least one spec had to fail:

| Mutation | Caught by |
|---|---|
| `splitEpisodes`: onlyB also includes the shared episodes | `episode-comparison` (4 tests) |
| `useSelectedCharacters.select` accepts the same character on both sides | `selection` (guard test) |
| `loadEpisodesView` requests episodes with only one character | `episodes-validation`, `episode-comparison`, `selection` |
| The pagination scroll effect skips the visibility check | `character-list` ("stays put when the column top is still in view") |
| Favorites no longer persist on toggle | `favorites` ("keeps the favorites after a reload") |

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
- [ ] **First-visit tour**: hint on Rick, then on Morty in #2, then the Episodes heading is in the viewport (on mobile, Character #2 after the first pick); no hint after a reload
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

Coverage is not a goal: behavior is verified by the feature specs and the mutation checks above. `vitest.config.mts` has no global threshold; only the pure rules and the API mapping keep a 100% per-file floor (`src/features/*/domain/**`, `src/services/adapters/**`), because every branch there is reachable and cheap to prove. The coverage report is still produced (`npm run test:coverage`) as information.

| Area | Floor |
|---|---|
| `features/*/domain`, `services/adapters` | 100% per file (enforced) |
| Everything else | None: proven by feature specs and E2E |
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
- [ ] The R6 validation is proven by a feature spec (screen + no episode request) and by E2E
- [ ] Feature specs use the fake repository, and only the repository tests stub `fetch`
- [ ] E2E runs against a production build, on desktop and mobile
- [ ] No snapshots, no fixed waits, no tests that depend on order
- [ ] CI is green and the README shows the badge and how to run each suite
