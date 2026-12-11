# Rendering Strategies — Rick & Morty Episodes (Next.js)

Which rendering strategy each part of the app uses, and why. Companion to [`design-patterns.md`](./design-patterns.md).

> Golden rule: a strategy is used only where the data needs it. The test is evaluated on **Functionality, Code Quality, UI/UX, Creativity, Testing**. Using SSR/SSG/ISR "to show we know them" lowers the Code Quality score; choosing them for a stated reason raises it.

---

## 1. The four strategies (quick reference)

| Strategy | When the HTML is built | Where | Use it when the data is... |
|---|---|---|---|
| **SSG** | Once, at build time | Build output | Never changing |
| **ISR** | At build, then again when it expires or on demand | Server, stored in the cache | Public, the same for everyone, changing occasionally |
| **SSR** | On every request | Server | Dependent on the request (params, cookies) |
| **CSR** | In the browser, after load | Client JS | Pure interaction or browser-only (localStorage) |

In the App Router there is no switch: Next picks the strategy from what the code uses. Reading `searchParams`, `cookies()` or `headers()` makes a route dynamic (SSR). Using none of them keeps it static (SSG).

---

## 2. What the data looks like

| Data | Source | Changes? | Same for every user? |
|---|---|---|---|
| Character pages (826 characters, 42 pages) | `GET /character?page=N` | Practically never | Yes |
| Selected characters (may not be on the current page) | `GET /character/1,2` | Practically never | Yes |
| Favorite characters' details | `GET /character/4,7,9` (from the browser) | Practically never | Yes |
| Episodes of the selection | `GET /episode/1,2,3` (one request) | Practically never | Yes |
| Which page / which characters are selected | URL search params (`design-patterns.md` §7) | On every click | No, per visitor |
| Favorites | localStorage (`design-patterns.md` §8) | On every click | No, per browser |

Conclusion: **the API data is public and static, but the view depends on the URL.** That combination decides everything below.

---

## 3. Decision per part of the app

| Part | Strategy | Why |
|---|---|---|
| `/` page (lists + episodes) | **SSR** | It reads `searchParams` (`p1`, `p2`, `c1`, `c2`), so it is rendered per request. That also makes shared links arrive fully rendered. |
| Calls to the Rick & Morty API | **Data cache with revalidation (ISR at data level)** | The responses are public and almost never change. Caching them makes SSR cheap: the server renders HTML but does not hit the API on every request. |
| Character card selection, pagination buttons | **CSR** (Client Components) | They only update the URL with `router.push`. The server renders the new state. |
| Favorites panel | **CSR** | localStorage exists only in the browser, so the server cannot know the IDs. `useFavoriteCharacters` fetches their details from the browser with the same repository (one batch request). Guarded with `useHydrated()` to avoid hydration mismatches. |
| `layout.tsx`, header, `not-found.tsx` | **Static (SSG)**, by default | They read no request data, so Next prerenders them without any extra work. |
| A page-level ISR route | **Not used** | The only page with data is dynamic because of `searchParams`. ISR applies to the data instead (row 2). |

### Data cache example

Set the cache explicitly. Since Next 15, `fetch` is **not** cached by default.

```ts
// services/rickAndMortyRepository.ts
const ONE_DAY = 60 * 60 * 24;

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`https://rickandmortyapi.com/api${path}`, {
    next: { revalidate: ONE_DAY },
  });
  if (!res.ok) throw new Error(`Rick & Morty API ${res.status}: ${path}`);
  return res.json() as Promise<T>;
}
```

**Decision: `cacheComponents` stays off**, even on Next 16. `fetch` + `revalidate` works on every current version, needs no extra config, and is easy to assert in the repository tests. Enabling `cacheComponents` would change how dynamic `searchParams` must be wrapped in Suspense for no gain in this app. When the same function runs in the browser (favorites), the `next` option is simply ignored.

Since Next 15, `searchParams` in `page.tsx` is a **Promise**: `const { c1, c2, p1, p2 } = await searchParams`, then validate with `parseSelection`.

---

## 4. Request flow

```
User clicks a card (Client Component)
  → router.push("/?c1=1&c2=2&p1=3&p2=1")      CSR: only the URL changes
  → page.tsx runs on the server               SSR: reads searchParams
      → loadCharacterPage(repo, p1), (p2)     data cache hit (no API call)
      → loadEpisodesView(repo, c1, c2):
          if c1 or c2 missing → { status: 'missing' } (no episode request)
          getCharactersByIds([c1, c2])        data cache hit
          getEpisodesByIds(union)             data cache hit, one request
          splitEpisodes(a, b)                 pure domain logic
  → streams the new HTML/RSC payload to the browser
```

The validation rule of the test ("do not show the episode sections until both characters are selected") is decided **on the server**: if `c1` or `c2` is missing, `EpisodesSection` receives no data and renders the `EmptyState` that says which character is missing.

---

## 5. Loading states (UI/UX)

- Wrap each section (`Character #1`, `Character #2`, `Episodes`) in its own `<Suspense>` with a skeleton fallback, so they stream independently. A slow episodes request does not block the character lists.
- Use `useTransition` around `router.push`. Inside a transition React keeps the current UI instead of re-showing the Suspense fallback, so the requested state is shown right away from the shared pending navigation: the picked card is selected in both columns and the episodes area switches to its skeleton while the new pair loads. Only a page change dims its column (`isPaging`).
- No route-level `loading.tsx`: `page.tsx` awaits nothing itself, and a route fallback would hide all sections behind one skeleton.
- Expected API failures are returned by the loaders as `status: 'error'` and rendered per section with a Retry (`router.refresh()`). `error.tsx` only catches unexpected crashes.

---

## 6. Alignment with `design-patterns.md`

`design-patterns.md` already reflects this strategy: server loaders (§4), dependency injection by parameter instead of React Context (§6), server and client containers (§3). There is one client-side fetch, for favorites, because only the browser knows them.

### Discarded alternative: everything CSR

Fetching in client hooks (`useCharacters`, `useEpisodes` with a Context-injected repository) also works and is simpler to test. It was discarded because:
- the first load shows skeletons instead of content, including for shared links;
- every visitor's browser calls the API directly, with no shared cache;
- it does not use the framework the position asks for (Next.js) for what it is good at.

---

## 7. Checklist

- [ ] `page.tsx` is a Server Component that reads `searchParams`
- [ ] Every API call has an explicit cache policy (`next: { revalidate }`)
- [ ] Only interactive pieces carry `"use client"`
- [ ] Episode sections are gated on the server when `c1` or `c2` is missing
- [ ] One `<Suspense>` per section; `useTransition` on navigation
- [ ] Favorites read localStorage only after hydration
- [ ] README explains each choice (link to this file)
