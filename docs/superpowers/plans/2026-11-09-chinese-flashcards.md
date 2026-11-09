# Chinese Flashcards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and deploy a browser-only Chinese flashcard app with JSON deck import, word and interview-sentence study, left-hand hotkeys, confidence scoring, and a simple consolidation table.

**Architecture:** A Vite-built React single-page app uses plain view state rather than URL routing. Domain parsing and normalization are isolated from browser persistence; React feature components consume a deck repository and progress repository backed by versioned `localStorage` keys. Bundled starter decks are static JSON assets validated by the same Zod schemas as user imports.

**Tech Stack:** npm, Vite, React, TypeScript, Tailwind CSS, shadcn/ui/Radix primitives, Zod, Vitest, React Testing Library, jsdom, GitHub Actions, GitHub Pages

**Spec:** `docs/superpowers/specs/2026-11-09-chinese-flashcards-design.md`

## Global Constraints

- Runtime is entirely client-side; no backend, accounts, analytics, or network storage.
- Persist only under `mcng:v1:decks`, `mcng:v1:progress`, and `mcng:v1:preferences`.
- Use one consistent off-white theme; never use `prefers-color-scheme` or automatic dark-mode classes.
- Respect `prefers-reduced-motion` without changing the color theme.
- Treat all imported values as text; never render imported HTML.
- Reject raw imports larger than 1 MiB, decks over 5,000 cards, deck names over 120 characters, and individual card text fields over 2,000 characters.
- Support repository deployment at `/my-chinese-not-good/` and later custom-domain deployment at `/`.
- Do not add a routing library, global state library, spaced-repetition scheduler, or session-history model.

## Review Focus

- Malformed, oversized, or HTML-bearing JSON must fail safely without partially changing storage — pinned in Task 2 and Task 3.
- Unavailable, quota-exceeded, or corrupt `localStorage` must produce recoverable UI state and a visible error — pinned in Task 3 and Task 4.
- Missing or colliding IDs must normalize deterministically without joining confidence for different cards — pinned in Task 2.
- Hotkeys must never fire while typing, selecting, or interacting with an open dialog — pinned in Task 5.
- The production artifact must load assets correctly from the GitHub repository subpath and from `/` for a custom domain — pinned in Task 8.

---

## File Structure

```text
.github/workflows/deploy.yml        GitHub Pages build and deploy workflow
docs/deployment.md                  Pages and custom-domain runbook
public/decks/*.json                 Bundled starter decks
src/app/AppShell.tsx                Top-level navigation and active-deck wiring
src/app/theme.css                   Fixed off-white tokens and responsive base styles
src/features/decks/                 Schemas, normalization, repositories, import/export UI
src/features/study/                 Card order, reveal state, hotkeys, flashcard UI
src/features/consolidation/         Search normalization and confidence table
src/shared/storage.ts               Safe localStorage adapter
src/test/                           Test setup and fixtures
```

Each file owns one responsibility; feature tests stay beside the feature they exercise.

### Task 1: Static React foundation and fixed theme

**Files:**
- Create: `package.json`, `package-lock.json`, `index.html`, `tsconfig.json`, `tsconfig.app.json`, `vite.config.ts`
- Create: `src/main.tsx`, `src/App.tsx`, `src/app/AppShell.tsx`, `src/app/theme.css`
- Create: `src/test/setup.ts`, `src/app/AppShell.test.tsx`
- Create: `.gitignore`, `components.json`

**Interfaces:**
- Produces: `type AppView = "study" | "consolidation" | "decks"`
- Produces: `AppShell({ initialView?: AppView }): JSX.Element`
- Consumes: none

- [ ] **Step 1: Initialize the project metadata and dependencies**

Run `git init` and `npm init -y`. Install runtime packages `react`, `react-dom`, `zod`, and `lucide-react`; install development packages `vite`, `@vitejs/plugin-react`, `typescript`, React type packages, `tailwindcss`, `@tailwindcss/vite`, `vitest`, `jsdom`, and the three React Testing Library packages. Configure shadcn in `components.json`, then add only `button`, `dialog`, `alert-dialog`, `tabs`, `table`, `input`, and `select`. Add `.superpowers/` and `dist/` to `.gitignore`.

- [ ] **Step 2: Write the failing shell test**

```tsx
it("switches among Study, Consolidation, and Decks without URL routing", async () => {
  const initialPathname = window.location.pathname
  render(<AppShell />)
  expect(screen.getByRole("heading", { name: /study/i })).toBeVisible()
  await userEvent.click(screen.getByRole("tab", { name: /consolidation/i }))
  expect(screen.getByRole("heading", { name: /consolidation/i })).toBeVisible()
  expect(window.location.pathname).toBe(initialPathname)
})
```

- [ ] **Step 3: Run the shell test and confirm the red state**

Run: `npm test -- src/app/AppShell.test.tsx`

Expected: FAIL because `AppShell` and the three views do not exist.

- [ ] **Step 4: Implement the shell and theme**

Create `AppShell({ initialView = "study" })` with accessible tab-style navigation and placeholder panels. In `theme.css`, define fixed warm off-white, surface, slate-text, muted-border, blue-accent, focus, and confidence tokens; include no `prefers-color-scheme` rule.

- [ ] **Step 5: Verify the foundation**

Run: `npm test -- src/app/AppShell.test.tsx && npm run build`

Expected: test PASS; Vite emits `dist/index.html` and hashed assets without TypeScript errors.

- [ ] **Step 6: Commit the foundation**

```bash
git add .gitignore package.json package-lock.json index.html tsconfig*.json vite.config.ts components.json src
git commit -m "feat: scaffold static flashcard app"
```

### Task 2: Deck schema, deterministic normalization, and starter content

**Files:**
- Create: `src/features/decks/types.ts`
- Create: `src/features/decks/schema.ts`
- Create: `src/features/decks/ids.ts`
- Create: `src/features/decks/normalize.ts`
- Create: `src/features/decks/loadBundledDecks.ts`
- Create: `src/features/decks/schema.test.ts`, `src/features/decks/normalize.test.ts`, `src/features/decks/loadBundledDecks.test.ts`
- Create: `public/decks/chinese-basics.json`
- Create: `public/decks/job-interview-essentials.json`
- Create: `public/decks/software-engineering-interview.json`
- Create: `public/decks/index.json`

**Interfaces:**
- Produces: `type CardKind = "word" | "sentence"`, `type Confidence = 1 | 2 | 3 | 4`
- Produces: `SourceCard`, `SourceDeck`, normalized `Card`, `Deck`, `DeckBackup`, and `ImportPayload`
- Produces: `type ImportPayload = { type: "deck"; deck: SourceDeck } | { type: "deck-backup"; deck: SourceDeck; confidence: Record<string, Confidence> }`
- Produces: `parseImportText(text: string): ImportPayload`
- Produces: `normalizeDeck(source: SourceDeck): Deck`
- Produces: `loadBundledDecks(fetcher?: typeof fetch, baseUrl?: string): Promise<Deck[]>`, defaulting `baseUrl` to `import.meta.env.BASE_URL`
- Consumes: none

- [ ] **Step 1: Define the failing schema tests**

```ts
it.each(["", "not json", oversizedJson, emptyCardsJson, tooManyCardsJson])(
  "rejects an invalid import without returning partial data",
  text => expect(() => parseImportText(text)).toThrow()
)
it("keeps markup as inert text", () =>
  expect(parseImportText(htmlBearingJson).deck.cards[0].translation).toBe("<img src=x onerror=alert(1)>")
)
```

- [ ] **Step 2: Define the failing normalization tests**

```ts
it("infers sentence cards and deterministic IDs", () => {
  const first = normalizeDeck(deckWithoutIds)
  const second = normalizeDeck(deckWithoutIds)
  expect(first).toEqual(second)
  expect(first.cards[0].kind).toBe("sentence")
})
it("assigns different deterministic IDs to colliding normalized text", () =>
  expect(new Set(normalizeDeck(collisionDeck).cards.map(card => card.id)).size).toBe(2)
)
```

- [ ] **Step 3: Run the domain tests and confirm the red state**

Run: `npm test -- src/features/decks/schema.test.ts src/features/decks/normalize.test.ts`

Expected: FAIL because schemas, types, and normalizers do not exist.

- [ ] **Step 4: Implement the domain contracts**

Implement `parseImportText`, Zod input limits, `normalizeDeck`, sentence inference, and stable slug-plus-short-hash IDs. Keep source and normalized types distinct so untrusted optional IDs cannot enter repositories before validation.

- [ ] **Step 5: Create and language-review the bundled decks**

Add approximately 15 Chinese Basics cards, 20 Job Interview Essentials cards, and 20 Software Engineering Interview cards. Every card includes simplified Chinese, traditional Chinese when different, tone-marked pinyin, natural English, and an explicit `kind`; review tone marks and script variants deliberately.

- [ ] **Step 6: Test bundled deck loading**

```ts
it("loads and validates all three indexed starter decks", async () => {
  const decks = await loadBundledDecks(mockFetcher)
  expect(decks.map(deck => deck.id)).toEqual([
    "chinese-basics", "job-interview-essentials", "software-engineering-interview"
  ])
  expect(decks.every(deck => deck.cards.length > 0)).toBe(true)
})
it("resolves the deck index beneath the Vite base path", async () => {
  await loadBundledDecks(mockFetcher, "/my-chinese-not-good/")
  expect(mockFetcher).toHaveBeenCalledWith("/my-chinese-not-good/decks/index.json")
})
```

- [ ] **Step 7: Verify the domain and content**

Run: `npm test -- src/features/decks && npm run build`

Expected: all deck tests PASS; all static deck files validate; production build PASS.

- [ ] **Step 8: Commit the domain model and starter decks**

```bash
git add src/features/decks public/decks
git commit -m "feat: add validated Chinese starter decks"
```

### Task 3: Safe local persistence, import replacement, and backups

**Files:**
- Create: `src/shared/storage.ts`, `src/shared/storage.test.ts`
- Create: `src/features/decks/deckRepository.ts`, `src/features/decks/deckRepository.test.ts`
- Create: `src/features/decks/progressRepository.ts`, `src/features/decks/progressRepository.test.ts`
- Create: `src/features/decks/backup.ts`, `src/features/decks/backup.test.ts`

**Interfaces:**
- Produces: `type StorageResult<T> = { ok: true; value: T } | { ok: false; error: StorageError }`
- Produces: `readJson<T>(storage: Storage, key: string, fallback: T): StorageResult<T>` and `writeJson<T>(storage: Storage, key: string, value: T): StorageResult<void>`
- Produces: `type DeckProgress = Record<string, Confidence>` and `type ProgressByDeck = Record<string, DeckProgress>`
- Produces: `createDeckRepository(storage: Storage): DeckRepository`
- Produces: `createProgressRepository(storage: Storage): ProgressRepository`
- Produces: `exportDeckBackup(deck: Deck, progress: DeckProgress): string`
- Produces: `restoreBackup(payload: DeckBackup, bundled: Deck[], deckRepository: DeckRepository, progressRepository: ProgressRepository): StorageResult<void>`
- `DeckRepository` methods: `list(): Deck[]`, `replace(deck: Deck, bundledIds: Set<string>): StorageResult<Deck>`, `remove(deckId: string): StorageResult<void>`, `reset(): StorageResult<void>`
- `ProgressRepository` methods: `get(deckId: string): DeckProgress`, `set(deckId: string, cardId: string, confidence: Confidence): StorageResult<void>`, `replace(deckId: string, progress: DeckProgress): StorageResult<void>`, `removeDeck(deckId: string): StorageResult<void>`, `reset(): StorageResult<void>`
- Consumes: normalized types and `parseImportText` from Task 2

- [ ] **Step 1: Write failing adapter and recovery tests**

```ts
it.each(["SecurityError", "QuotaExceededError"])("returns a visible error for %s", name => {
  const storage = throwingStorage(name)
  expect(writeJson(storage, "key", {})).toMatchObject({ ok: false })
})
it("quarantines corrupt JSON and returns an empty recoverable value", () =>
  expect(readJson(storageWith("mcng:v1:decks", "{"), "mcng:v1:decks", [])).toMatchObject({ ok: false })
)
```

- [ ] **Step 2: Write failing repository transaction tests**

Cover ordinary replacement preserving matching-card confidence, pruning orphan scores, preventing bundled-ID shadowing, confirmed deletion removing confidence, and failed writes leaving the previous serialized state unchanged.

- [ ] **Step 3: Write failing backup tests**

Cover user backups replacing both deck and full confidence map, bundled backups restoring matching confidence only, missing ratings becoming “Not rated,” and invalid card IDs rejecting the complete restore.

- [ ] **Step 4: Run persistence tests and confirm the red state**

Run: `npm test -- src/shared/storage.test.ts src/features/decks/*Repository.test.ts src/features/decks/backup.test.ts`

Expected: FAIL because adapters, repositories, and transactions do not exist.

- [ ] **Step 5: Implement atomic repository operations**

Implement versioned keys and copy-on-write serialization: validate the next complete state, snapshot affected serialized values, perform all required writes, and roll back earlier writes if a later write fails. Update in-memory state only after all writes succeed. Preserve unreadable raw values until the learner explicitly resets them.

- [ ] **Step 6: Implement import, delete, export, and restore policies**

Implement the exact collision and backup rules from the spec using repository methods rather than direct `localStorage` calls from React components.

- [ ] **Step 7: Verify persistence behavior**

Run: `npm test -- src/shared src/features/decks && npm run build`

Expected: all adapter, repository, backup, and previous domain tests PASS; build PASS.

- [ ] **Step 8: Commit persistence**

```bash
git add src/shared src/features/decks
git commit -m "feat: persist decks and confidence locally"
```

### Task 4: Deck management, upload, paste, export, and reset UI

**Files:**
- Create: `src/features/decks/DecksView.tsx`, `src/features/decks/DecksView.test.tsx`
- Create: `src/features/decks/ImportDeckDialog.tsx`, `src/features/decks/ImportDeckDialog.test.tsx`
- Create: `src/features/decks/DeckActions.tsx`
- Modify: `src/app/AppShell.tsx`, `src/app/AppShell.test.tsx`

**Interfaces:**
- Produces: `DecksView({ bundledDecks, deckRepository, progressRepository, onSelectDeck }: { bundledDecks: Deck[]; deckRepository: DeckRepository; progressRepository: ProgressRepository; onSelectDeck: (deckId: string) => void }): JSX.Element`
- Produces: `ImportDeckDialog({ open, onOpenChange, onImport }: { open: boolean; onOpenChange: (open: boolean) => void; onImport: (text: string) => StorageResult<{ deckId: string }> }): JSX.Element`
- Consumes: loaders, schemas, repositories, and backup functions from Tasks 2–3

- [ ] **Step 1: Write failing management-flow tests**

```tsx
it("imports the same valid deck through upload and paste", async () => { /* assert one normalized deck */ })
it("shows field errors and leaves the deck list unchanged after invalid paste", async () => { /* assert */ })
it("reports storage failure instead of claiming success", async () => { /* inject failing repository */ })
it("requires confirmation before deleting a deck and its confidence", async () => { /* assert */ })
```

- [ ] **Step 2: Run management tests and confirm the red state**

Run: `npm test -- src/features/decks/DecksView.test.tsx src/features/decks/ImportDeckDialog.test.tsx`

Expected: FAIL because the management UI does not exist.

- [ ] **Step 3: Implement deck selection and actions**

Render bundled and user decks with clear source labels. Provide select, export, reset-confidence, and user-deck delete actions; use accessible shadcn alert dialogs for destructive confirmations.

- [ ] **Step 4: Implement the shared import dialog**

Use one validation pipeline for `.json` file text and pasted text. Display actionable schema issues, replacement confirmation, 1 MiB rejection, and storage errors; disable global shortcuts while the dialog or its fields are active.

- [ ] **Step 5: Verify management flows**

Run: `npm test -- src/features/decks src/app/AppShell.test.tsx`

Expected: all deck UI and domain tests PASS.

- [ ] **Step 6: Commit deck management**

```bash
git add src/features/decks src/app
git commit -m "feat: add local deck import and management"
```

### Task 5: Flashcard reveal state, left-hand hotkeys, and confidence

**Files:**
- Create: `src/features/study/order.ts`, `src/features/study/order.test.ts`
- Create: `src/features/study/session.ts`, `src/features/study/session.test.ts`
- Create: `src/features/study/useStudyHotkeys.ts`, `src/features/study/useStudyHotkeys.test.tsx`
- Create: `src/features/study/Flashcard.tsx`, `src/features/study/Flashcard.test.tsx`
- Create: `src/features/study/StudyView.tsx`, `src/features/study/ShortcutHelpDialog.tsx`
- Modify: `src/app/AppShell.tsx`

**Interfaces:**
- Produces: `createStudyOrder(cardIds: string[], shuffled: boolean, random?: () => number): string[]`
- Produces: `createStudySession(deck: Deck, options: { shuffled: boolean; random?: () => number }): StudySession`
- Produces: `reduceStudySession(state: StudySession, action: StudyAction): StudySession`
- Produces: `useStudyHotkeys(actions: StudyHotkeyActions, enabled: boolean): void`
- `StudyAction` is `{ type: "previous" | "next" | "toggle-pinyin" | "toggle-translation" | "reveal-all" | "reveal-next" | "toggle-shuffle" } | { type: "rate"; confidence: Confidence }`; `StudyHotkeyActions` exposes one callback for each action plus `showHelp()`
- Consumes: `Deck`, `Confidence`, and progress repository from Tasks 2–3

- [ ] **Step 1: Write failing pure session tests**

Test stable Fisher–Yates order within a run, wraparound previous/next, reveal sequence `characters → pinyin → translation`, `F` reveal-all, shuffle-off restoring source order around the current card, and confidence `1`–`4` advancing in the active order.

- [ ] **Step 2: Write failing hotkey tests**

```tsx
it.each([["a","previous"],["d","next"],["w","pinyin"],["e","translation"],["f","all"],["t","shuffle"]])(
  "%s triggers %s", async (key, action) => { /* assert action once */ }
)
it.each(["input", "textarea", "select", "contenteditable"])(
  "does not fire shortcuts while %s owns focus", async target => { /* assert none */ }
)
it("prevents Space scrolling only when study hotkeys own the event", async () => { /* assert */ })
```

- [ ] **Step 3: Run study tests and confirm the red state**

Run: `npm test -- src/features/study`

Expected: FAIL because study state and components do not exist.

- [ ] **Step 4: Implement session state and shortcuts**

Keep the permutation and current card in memory only; persist only selected deck, shuffle preference, and confidence. Map `A`, `W`, `E`, `D`, `F`, `T`, `Space`, `1`–`4`, and `?` exactly as specified.

- [ ] **Step 5: Implement responsive word and sentence cards**

Render characters first, omit duplicate traditional text, and hide pinyin/translation until revealed. Apply word typography separately from the 900px-wide sentence treatment; provide visible controls and a shortcut-help dialog equivalent to every hotkey.

- [ ] **Step 6: Verify study behavior**

Run: `npm test -- src/features/study src/features/decks/progressRepository.test.ts && npm run build`

Expected: all study, hotkey, progress, and build checks PASS.

- [ ] **Step 7: Commit flashcards**

```bash
git add src/features/study src/app/AppShell.tsx
git commit -m "feat: add keyboard-first Chinese flashcards"
```

### Task 6: Searchable confidence consolidation view

**Files:**
- Create: `src/features/consolidation/search.ts`, `src/features/consolidation/search.test.ts`
- Create: `src/features/consolidation/ConsolidationView.tsx`, `src/features/consolidation/ConsolidationView.test.tsx`
- Modify: `src/app/AppShell.tsx`

**Interfaces:**
- Produces: `normalizeSearchText(value: string): string`
- Produces: `filterCards(cards: Card[], query: string, confidence: Confidence | "unrated" | "all", progress: DeckProgress): Card[]`
- Produces: `ConsolidationView({ deck, progress, decks, onSelectDeck }: { deck: Deck; progress: DeckProgress; decks: Deck[]; onSelectDeck: (deckId: string) => void }): JSX.Element`
- Consumes: deck and confidence types from Task 2 and progress from Task 3

- [ ] **Step 1: Write failing search tests**

```ts
it.each([["xue xi","xué xí"],["lv","lǜ"],["lu:","lǜ"]])(
  "%s matches stored pinyin %s", (query, pinyin) =>
    expect(filterCards([card({ pinyin })], query, "all", {})).toHaveLength(1)
)
it("searches simplified, traditional, and English", () => { /* assert each */ })
it("filters confidence 1-4 and unrated without inventing aggregate history", () => { /* assert */ })
```

- [ ] **Step 2: Run consolidation tests and confirm the red state**

Run: `npm test -- src/features/consolidation`

Expected: FAIL because search and the table do not exist.

- [ ] **Step 3: Implement normalization and filtering**

Normalize Unicode, lowercase Latin text, strip pinyin tone marks, and equate `ü`, `v`, and `u:` for search only; preserve the original displayed text.

- [ ] **Step 4: Implement the simple table-first view**

Render deck selector, card count, search, confidence filter, and columns for characters, pinyin, translation, and numeric/text confidence. Include no sessions, dates, streaks, charts, or dashboard metrics.

- [ ] **Step 5: Verify consolidation**

Run: `npm test -- src/features/consolidation && npm run build`

Expected: search and component tests PASS; build PASS.

- [ ] **Step 6: Commit consolidation**

```bash
git add src/features/consolidation src/app/AppShell.tsx
git commit -m "feat: add vocabulary confidence view"
```

### Task 7: Accessibility, responsive layout, and end-to-end integration

**Files:**
- Modify: `src/app/theme.css`, `src/app/AppShell.tsx`
- Modify: feature components and tests from Tasks 4–6
- Create: `src/app/App.integration.test.tsx`

**Interfaces:**
- Produces: complete in-browser app composition
- Consumes: all interfaces from Tasks 1–6

- [ ] **Step 1: Write failing integration tests**

Test the flow `select bundled deck → study sentence → reveal → rate 3 → open consolidation → see confidence 3 → reload repositories → see confidence 3`. Also assert visible focus, dialog focus restoration, duplicate traditional omission, and usable accessible names for icon-only controls.

- [ ] **Step 2: Run integration tests and confirm the red state**

Run: `npm test -- src/app/App.integration.test.tsx`

Expected: FAIL until the repositories and views are wired together.

- [ ] **Step 3: Wire application state and error boundaries**

Load bundled decks, repositories, selected deck, and saved shuffle preference once at the shell boundary. Add explicit loading, no-deck, corrupt-storage, quota-failure, and reset-recovery states.

- [ ] **Step 4: Complete responsive and accessibility behavior**

Move the shortcut rail below sentence cards on narrow screens, avoid ordinary horizontal scrolling, keep confidence textual as well as colored, apply CJK font fallbacks, preserve visible focus, and restrict animation under `prefers-reduced-motion`.

- [ ] **Step 5: Verify the full app**

Run: `npm test && npm run build && npm run preview`

Expected: all tests PASS; build PASS; manual desktop and narrow-screen checks confirm fixed off-white colors, keyboard navigation, sentence wrapping, and persistence after reload.

- [ ] **Step 6: Commit integration polish**

```bash
git add src
git commit -m "feat: integrate accessible offline study flow"
```

### Task 8: GitHub Pages build, deployment, and custom-domain runbook

**Files:**
- Modify: `vite.config.ts`, `package.json`
- Create: `.github/workflows/deploy.yml`
- Create: `docs/deployment.md`
- Create: `scripts/verify-dist.mjs`

**Interfaces:**
- Produces: `npm run build:pages`, `npm run verify:dist`
- Consumes: complete app from Tasks 1–7

- [ ] **Step 1: Write the failing artifact verification**

Implement the assertion contract first: `verify-dist.mjs` must fail unless `dist/index.html` references assets beneath the supplied expected base, every referenced local asset exists, and `dist/decks/index.json` plus its three indexed JSON files exist. Run it before adding the Pages base configuration.

- [ ] **Step 2: Confirm repository-subpath verification fails**

Run: `npm run build && EXPECTED_BASE=/my-chinese-not-good/ npm run verify:dist`

Expected: FAIL because the build is not yet configured for the repository subpath.

- [ ] **Step 3: Add environment-controlled Vite base configuration**

Set `base` from `VITE_BASE_PATH`, defaulting to `/my-chinese-not-good/`. Define `build:pages` with that repository base and document `VITE_BASE_PATH=/ npm run build` for the custom-domain build.

- [ ] **Step 4: Add the Pages workflow**

Create a least-privilege GitHub Actions workflow triggered by pushes to `main` and manual dispatch: checkout, Node LTS with npm cache, `npm ci`, full tests, `npm run build:pages`, artifact verification, Pages configuration, artifact upload from `dist/`, and deployment.

- [ ] **Step 5: Document initial Pages and custom-domain setup**

In `docs/deployment.md`, cover selecting GitHub Actions as the Pages source, the repository URL, changing the build base to `/`, adding and verifying the custom domain, configuring DNS, waiting for propagation, and enforcing HTTPS. Link the official Vite and GitHub Pages guides.

- [ ] **Step 6: Verify both base-path builds**

Run:

```bash
npm test
npm run build:pages
EXPECTED_BASE=/my-chinese-not-good/ npm run verify:dist
VITE_BASE_PATH=/ npm run build
EXPECTED_BASE=/ npm run verify:dist
```

Expected: all tests PASS; both builds PASS artifact verification; no asset URL is tied to a developer machine.

- [ ] **Step 7: Commit deployment support**

```bash
git add vite.config.ts package.json package-lock.json .github docs/deployment.md scripts/verify-dist.mjs
git commit -m "ci: deploy static app to GitHub Pages"
```

### Task 9: Final acceptance and release readiness

**Files:**
- Modify only files required by defects found during acceptance

**Interfaces:**
- Produces: release-ready static app
- Consumes: all prior tasks

- [ ] **Step 1: Run the automated acceptance suite**

Run: `npm ci && npm test && npm run build:pages && EXPECTED_BASE=/my-chinese-not-good/ npm run verify:dist`

Expected: clean install, all tests, TypeScript checks, production build, and artifact verification PASS.

- [ ] **Step 2: Run the manual keyboard acceptance pass**

Verify `A`, `W`, `E`, `D`, `F`, `T`, `Space`, `1`–`4`, and `?`; verify none fire in search/import fields or dialogs; verify visible buttons provide equivalent actions.

- [ ] **Step 3: Run the manual data acceptance pass**

Verify upload, paste, replacement, export, restore, bundled-confidence restore, deletion, reset, malformed JSON, 1 MiB rejection, quota error presentation, reload persistence, and inert display of markup-bearing text.

- [ ] **Step 4: Run the manual visual acceptance pass**

Verify off-white appearance with both OS light and dark preferences, word and long interview-sentence wrapping at desktop and narrow widths, shortcut-rail repositioning, reduced motion, focus visibility, and no unintended horizontal scrolling.

- [ ] **Step 5: Smoke-test the deployed Pages URL**

After the workflow succeeds, load the repository URL in a fresh browser profile, study and rate one card, reload, confirm confidence persistence, and verify browser console and network panels contain no failed local asset requests.

- [ ] **Step 6: Commit only acceptance fixes, if any**

```bash
git add <exact-fixed-files>
git commit -m "fix: address release acceptance findings"
```

Skip this commit when acceptance finds no defects.
