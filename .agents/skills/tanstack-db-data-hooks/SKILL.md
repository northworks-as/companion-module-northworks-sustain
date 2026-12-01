---
name: tanstack-db-data-hooks
description: >-
  How sustain's desktop renderer reads synced data: TanStack DB live query
  collections at module scope, read with useLiveQuery, with stable list
  references. Use before adding or changing a data hook (anything in
  apps/desktop/src/renderer/src/data/ that reads a PowerSync collection), a
  component that derives data from synced tables, or a TanStack table's
  `data` — and when chasing a render loop, a freeze, or a list that comes
  back as a new array every render.
---

# TanStack DB data hooks

The desktop renderer's synced data lives in TanStack DB collections over the
PowerSync tables (`apps/desktop/src/renderer/src/lib/powersync/collections.ts`).
Those collections are already outside React. A data hook's job is to
**subscribe** to derived data, not to compute it.

The upstream docs ship with the installed version — read them for API detail
(they target 0.6.17; the repo has `@tanstack/db` 0.8.0 / `@tanstack/react-db`
0.3.0 — check `dist/esm/*.d.ts` when a signature matters):

- `apps/desktop/node_modules/@tanstack/db/skills/db-core/live-queries/SKILL.md`
  — query builder, joins, `toArray` / `materialize` includes, operators,
  common mistakes
- `apps/desktop/node_modules/@tanstack/db/skills/db-core/live-queries/references/operators.md`
- `apps/desktop/node_modules/@tanstack/react-db/skills/react-db/SKILL.md`
  — `useLiveQuery`, query identity, `queryKey`
- `apps/desktop/node_modules/@tanstack/db/skills/db-core/collection-setup/references/powersync-adapter.md`

## The rules

1. **Join, filter and sort in the query.** Data derived from more than one
   table is a live query collection, created **once at module scope** and
   shared by every subscriber. TanStack DB maintains it incrementally (only
   changed rows are recomputed). Never subscribe to several whole base
   collections and join them in a `useMemo` — that re-runs the join from
   scratch for every caller on every change, and the upstream docs list it as
   a CRITICAL mistake.
2. **Only the inexpressible stays in JS** — a small pure function over the
   joined rows, in a `*-compose.ts` file with a Vitest test (no I/O, so it
   runs in the `node` project). Examples: trimmed-string fallbacks, initials,
   branding an id.
3. **A list hook returns a list, never `undefined`.** "None" is one shared
   module-level empty array. Callers that must tell "loading" from "none" use
   `isReady` — never `isLoading` (see the status gotcha below). Never write
   `const { data: x = [] } = useX()` at a call site.
4. **Memoise on the snapshot's `data` array, never on row identity.**
5. **A TanStack *table* that does not paginate sets
   `autoResetPageIndex: false`.**

## Worked example: organizations

`apps/desktop/src/renderer/src/data/org-collections.ts`:

```ts
export const orgsWithMembersCollection = createLiveQueryCollection((q) =>
    q
      .from({ o: organizationsCollection })
      .orderBy(({ o }) => coalesce(o.name, ""), {
        direction: "asc",
        stringSort: "locale",
        locale: "en",
      })
      .select(({ o }) => ({
        id: o.id,
        name: o.name,
        members: toArray(
          q
            .from({ m: organizationMembersCollection })
            .leftJoin({ p: profilesCollection }, ({ m, p }) =>
              eq(m.user_id, p.id),
            )
            .where(({ m }) => eq(m.org_id, o.id))
            .select(({ m, p }) => ({ userId: m.user_id, role: m.role, name: p?.name /* … */ })),
        ),
      })),
);
```

`data/orgs.ts` reads it:

```ts
const NO_ORGS: Organization[] = [];

export function useOrgs(): { data: Organization[]; isReady: boolean } {
  const { data: rows, isReady } = useLiveQuery(orgsWithMembersCollection);
  const data = useMemo(
    () => (rows?.length ? rows.map(toOrganization) : NO_ORGS),
    [rows],
  );
  return { data, isReady };
}
```

`useOrgMembers` picks the current org out of `useOrgs()` and resolves device
names in a `useMemo` over `[members, deviceByUserId]`; `useMyRole` finds the
user in that. Every input to those memos keeps its reference until the data
behind it changes, so the outputs do too.

## Gotchas (verified on 0.8.0)

- **Gate on `isReady`, not `isLoading`.** A collection is `idle | loading |
  ready | error | cleaned-up` (a hook query that returned `undefined` is
  `disabled`). `isLoading` is only `status === "loading"` and `isReady` only
  `=== "ready"`, so in `error` and `cleaned-up` both are false — and a hook
  gated on `isLoading` reads a failed source as an empty database:
  `useSetlist` returned `null` ("deleted"), `useSetlists` an empty list that
  App.tsx acted on. Every hook returns `isReady`; `useSetlist` is `undefined`
  until both of its collections are ready and `null` only after that. A live
  query is ready only when *every* source collection is, and a PowerSync
  collection is ready after its first local read — before the first sync.
  `catalog-readiness.test.tsx` pins this with two gated sources.
- **Keep `noImplicitAny` on.** `@electron-toolkit/tsconfig` turns it off,
  and `apps/desktop/tsconfig.{web,node}.json` turn it back on. With it off,
  the `createLiveQueryCollection((q) => …)` shorthand silently types every
  row as `any` (TypeScript cannot infer its `TQuery` through the overload's
  intersection and widens it). Both the shorthand and the
  `createLiveQueryCollection({ query })` config form are typed with it on —
  use the shorthand unless you need config (`getKey`, `gcTime`, …). To check
  a new collection's row type, assign one to a wrong type and read the
  error; a silent pass means `any`.
- **TS2742 / TS2883 "cannot be named without a reference to
  `.pnpm/@standard-schema+spec…`"** on an exported collection: the inferred
  type mentions `StandardSchemaV1`, and under pnpm a package is only
  nameable by its bare specifier once the program imports it. `tsconfig.web`
  is `composite`, so the IDE and `pnpm typecheck` both check declaration
  portability. `@standard-schema/spec` is a desktop devDependency; add
  `import type {} from "@standard-schema/spec";` to the file (see
  `data/org-collections.ts`) rather than hand-writing the row type.
- **`toArray` children update in place.** When a nested child row changes,
  the parent row object and its array keep their identity; only the
  `useLiveQuery` snapshot's `data` array is new. A `WeakMap` keyed on row
  objects served stale roles here. Key memos on `data`.
- **`useLiveQuery(collection)` keeps `data` stable** until the collection
  changes (`useSyncExternalStore` over a cached snapshot), but each hook call
  has its own observer, so two components get two arrays. Stability is per
  subscriber — enough for memo deps and table `data`.
- **A hook a busy view reads shares its output.** Every subscribed
  collection re-emits on *any* change in it — a synced edit passes through
  optimistic → persisting → synced, several emissions — and a composer
  (`composeSetlist`, `composeSong`) mints fresh objects each time. So
  `useSetlist` returns its previous setlist while `dataEqual`, and its
  unchanged parts when not, and `useLibrarySongs` keeps unchanged songs
  (`useStructuralShare` with TanStack Query's `replaceEqualDeep` / `reuseUnchanged`,
  `lib/reuse-unchanged.ts`). This cannot
  stop the subscriber re-rendering, but it keeps every memo keyed on the
  value, and every memo'd child handed part of it, from doing work.
  `catalog-collections.test.tsx` pins both ("keeps … identity when only …
  change").
- **Locale sorting is an `orderBy` option**: `{ stringSort: "locale",
  locale: "en" }`. Pin `"en"` — the host locale collates differently on a
  Norwegian Windows machine than in CI.
- **Joins are equality-only** (`eq`), `limit`/`offset` need `orderBy`, and
  `||` / ternaries do not build expressions — use `coalesce` / `caseWhen`.
- **`fn.select` / `fn.where`** run arbitrary JS but cannot be optimized; in a
  `useLiveQuery` they also need an explicit `queryKey`. Prefer a pure JS
  step after the query.
- **Never `where`, join or otherwise query *on top of* a collection that has
  `toArray` includes.** Verified on 0.8.0 with in-memory collections: a
  `where` over one returns the nested arrays as **`null`** after any parent
  change (a setlist renamed, a song retitled), and a `join` against one does
  not emit when a nested row changes (an artist renamed), so the UI goes
  stale. Subscribe to such a collection directly and pick the rows you need
  (current org, library, setlist id) in a `useMemo` over the snapshot's
  `data` — `useSetlists`, `useLibrarySongs` and `useSetlist` do this, and
  `catalog-collections.test.tsx` fails if `useSetlists` goes back to a
  `where`. Direct subscriptions see every nested and parent change.
- **On a plain base collection, filter and sort in the hook's query** —
  `useLiveQuery((q) => currentOrgId ? q.from({ t: tagsCollection }).where(({ t }) => eq(t.org_id, currentOrgId)).orderBy(…) : undefined)`
  (`useOrgTags`, `useOrgArtists`, `useLibraryId`, `useOrgPlacements`). A
  captured value is part of the derived query identity: changing it re-runs
  the query, leaving it alone keeps the same `data`. Returning `undefined`
  disables the query (`status: "disabled"`, `data` undefined).
- **Without a `DbClient`, every `useLiveQuery(q => …)` call builds its own
  pipeline** — there is no sharing by query hash. That is why expensive joins
  are module-level collections and hook queries stay single-table.

## Checking your change

- **Test a derived collection in memory** —
  `apps/desktop/src/renderer/src/data/org-collections.test.tsx` is the
  template. `vi.mock("../lib/powersync/collections", …)` swaps the PowerSync
  collections for `localOnlyCollectionOptions` ones under the same export
  names (and mocks `../lib/powersync/db` and `./transport` out of reach), so
  the *production* query runs against rows the test inserts, updates and
  deletes. Cover the join and nesting, the sort, and that changes flow
  through; then `renderHook` the hooks with a `QueryClientProvider` and
  assert (a) an update reaches the hook's output and (b) a re-render returns
  the *same* list (`toBe`). Settle in-flight work in `act` before capturing
  a reference, or a late query result reads as a false failure. It is a
  `.test.tsx`, so it runs in the `dom` project.
- `pnpm --filter sustain test:unit` for the pure compose step.
- `apps/desktop/tests/viewer-readonly.spec.ts` counts React scheduler posts
  per second for a viewer on Organization, Setlists, Library and Live
  (~20/s idle, thousands in a render loop). Add a view there when it renders
  a list from a data hook.
- Any role/membership change in e2e goes through SQLite
  (`__testSetMyRole`), so it exercises the collection's incremental path —
  if a role change does not show up, suspect a memo keyed on row identity.

## The derived collections

| Collection | File | Nests | Read by |
|---|---|---|---|
| `orgsWithMembersCollection` | `data/org-collections.ts` | members ⟕ profiles | `useOrgs`, `useOrgMembers`, `useMyRole` |
| `songsWithDetailsCollection` | `data/song-collections.ts` | artists (sorted), edits ⟕ profiles, uses | `useLibrarySongs`, `useSetlist` |
| `setlistsWithDetailsCollection` | `data/setlist-collections.ts` | rows ⟕ song title, tags (sorted), edits ⟕ profiles | `useSetlists`, `useSetlist` |

Per-row composers (`toOrganization`, `composeSong`, `composeSetlistSummary`,
`composeSetlist`) live in the matching `*-compose.ts` with unit tests; the
in-memory tests are `org-collections.test.tsx` and
`catalog-collections.test.tsx`.

## Status

Organizations, songs, setlists, placements, tags, artists and the library id
follow these rules. Still outside them: `useSongVersions`
(`data/song-versions.ts`), which reads the whole `song_versions` table for
every org and lets `composeSongVariants` group it per song in JS, and the two
catalog bridges (`usePadCatalogBridge`, `useDeviceLibraryBridge`), which copy
live query results into Zustand stores partly so non-React code can read
them.
