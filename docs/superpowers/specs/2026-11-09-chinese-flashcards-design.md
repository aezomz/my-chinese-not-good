# Chinese Flashcard Static App — Design

## Intent

Build a small, keyboard-first Chinese vocabulary study app that runs entirely in the browser and deploys as static files on GitHub Pages. Learners can study shared class decks or import their own JSON without creating an account or sending data to a server.

## Goals

- Accept both vocabulary and full sentences containing simplified Chinese, optional traditional Chinese, Hanyu Pinyin, and a native-language translation (English by default).
- Ship default class decks with the static site.
- Let learners import decks through a local JSON file or pasted JSON.
- Persist imported decks and per-card confidence scores in browser `localStorage`.
- Provide a focused flashcard view with left-hand keyboard controls.
- Provide a simple consolidation view for searching vocabulary and checking confidence.
- Compile to static files and deploy automatically to GitHub Pages.
- Use one consistent off-white visual theme on every device.

## Non-goals

- User accounts, authentication, synchronization, or server-side storage.
- A backend, API, database, analytics service, or cloud persistence.
- Session history, streaks, charts, spaced-repetition scheduling, or complex study summaries.
- Automatic dark mode or operating-system theme detection.
- Editing the source vocabulary inside the first version of the app.
- Audio pronunciation or automatic pinyin generation in the first version.

## Constraints

- The application must work as a static GitHub Pages deployment.
- All runtime functionality must execute in the browser.
- User data must remain on the learner's current browser/device.
- Clearing site storage or switching browsers/devices removes local imported decks and confidence data unless the learner exports it first.
- Keyboard shortcuts must avoid typing contexts such as the JSON paste area and search field.
- The app must work with both a repository subpath and a later custom domain.

## Approaches considered

### 1. Vite + React + TypeScript + Tailwind CSS + shadcn/ui + Zod

Selected. React fits the stateful flashcard interaction and keyboard controls; Vite produces a straightforward static build; shadcn/ui supplies accessible primitives without defining the whole interface; and Zod provides runtime validation for untrusted imported JSON.

### 2. Vite + Vue + TypeScript

Viable and compact, but the requested shadcn ecosystem is primarily React-oriented and this project gains no meaningful advantage from choosing Vue.

### 3. SvelteKit with static output

Also viable, but adds a less familiar static-adapter setup and offers fewer benefits for this small application than a plain Vite build.

## Product structure

The app has three top-level views:

1. **Flashcards** — focused study interface.
2. **Consolidation** — searchable vocabulary and confidence table.
3. **Decks** — bundled decks plus import, paste, export, select, and delete controls.

Client-side view state can use a simple React view switch rather than a routing library. This avoids GitHub Pages deep-link and fallback complications.

## Data model

The import format should accept either a deck object or a versioned backup object. A simple deck object looks like:

```json
{
  "schemaVersion": 1,
  "id": "hsk-class-1",
  "name": "HSK Class 1",
  "nativeLanguage": "en",
  "cards": [
    {
      "id": "xue-xi",
      "kind": "word",
      "simplified": "学习",
      "traditional": "學習",
      "pinyin": "xué xí",
      "translation": "to study; to learn"
    }
  ]
}
```

Rules:

- `schemaVersion`, deck `name`, and a non-empty `cards` array are required.
- Deck and card IDs are optional at the learner-facing import boundary. When omitted, the importer generates deterministic normalized IDs from normalized deck/card content and saves the normalized form. Repeated imports of unchanged content produce the same IDs across reloads and app versions. If generated IDs collide, append a deterministic short content hash; never silently bind two different cards to one progress record.
- Each card requires `simplified`, `pinyin`, and `translation`.
- `kind` may be `word` or `sentence`. It is optional for convenient imports; when omitted, the normalizer infers `sentence` when the simplified text contains sentence punctuation or exceeds eight Han characters, otherwise `word`.
- `traditional` is optional because some simplified and traditional forms are identical or a deck may only contain one script.
- `nativeLanguage` defaults to `en` when omitted.
- IDs must be unique within their scope.
- Zod validates the complete input before anything is saved.
- Invalid input is rejected with actionable field-level errors and does not partially modify stored data.
- An imported deck cannot shadow a bundled deck ID; the learner must rename it or cancel.
- Importing an existing user-deck ID asks the learner to replace it or cancel. Replacement preserves confidence for matching card IDs and removes confidence records for cards that no longer exist.
- `cards: []` is rejected during import. The empty-deck UI remains a defensive state for corrupted or unexpectedly missing data.

## Local persistence

Use namespaced and versioned `localStorage` keys:

- `mcng:v1:decks` — imported user decks.
- `mcng:v1:progress` — confidence by deck ID and card ID.
- `mcng:v1:preferences` — selected deck and optional shuffle preference.

Bundled decks remain static JSON assets and are not duplicated into local storage. Progress may apply to bundled and imported decks. Confidence values are `1`, `2`, `3`, or `4`; a missing value means “Not rated.”

The Decks view should allow exporting any bundled or imported deck and its confidence data to a versioned backup JSON object so learners can create backups or transfer data manually. The same upload and paste flows accept this backup format and restore both the normalized deck and its confidence values after validation. A backup contains `schemaVersion`, `type: "deck-backup"`, the deck object, and a card-ID-to-confidence map.

Backup restore rules:

- A bundled-deck backup restores confidence onto the existing bundled deck after validating the bundled deck ID and matching card IDs; it does not replace bundled vocabulary.
- A user-deck backup is authoritative: it replaces the matching user deck and replaces its complete confidence map. Missing confidence entries become “Not rated.”
- Ordinary non-backup deck replacement preserves confidence for matching card IDs as described above.

## Flashcard behavior

The card initially displays simplified Chinese and traditional Chinese when available. Pinyin and translation start hidden for each new card. Word cards emphasize very large characters. Sentence cards use a wider responsive text area, smaller adaptive typography, natural line wrapping, and increased line height so realistic interview answers remain readable.

Sentence layout rules:

- Desktop study content may grow to approximately 900px of text width inside the card.
- Chinese sentence text scales within an approximate 32–49px range based on available width and content length.
- Pinyin and translation share the same generous text width and wrap without truncation.
- On narrow screens, Chinese text scales to approximately 28–32px and the shortcut reference moves below the card.
- The layout must never use horizontal scrolling for ordinary sentence content.

Keyboard controls:

| Key | Action |
| --- | --- |
| `A` | Previous card |
| `D` | Next card |
| `W` | Toggle pinyin |
| `E` | Toggle English/native-language translation |
| `F` | Reveal all fields |
| `T` | Toggle shuffle |
| `Space` | Reveal the next hidden field |
| `1`–`4` | Set confidence and advance to the next card |
| `?` | Open keyboard shortcut help |

Shortcut handling rules:

- Do not fire shortcuts when an input, textarea, select, dialog text field, or content-editable element has focus.
- Prevent the browser's default Space scrolling only while the flashcard view owns the shortcut.
- Buttons remain visible and clickable so the app is usable without a keyboard.
- The help dialog explains the confidence scale in addition to listing shortcuts.
- Study order is a stable permutation for the active run. Turning shuffle on creates one new Fisher–Yates permutation; it does not reshuffle after every card.
- Previous and next wrap at the start and end of the deck. Rating confidence advances using the same order.
- Turning shuffle off restores source order while keeping the current card selected when possible.
- An active run lasts until reload, deck switch, or shuffle is turned off. Current card and permutation are not persisted; a reload starts a fresh run and creates a new permutation when the saved shuffle preference is on.

Proposed confidence labels:

1. Again — did not recall.
2. Hard — recalled with difficulty.
3. Good — recalled correctly.
4. Easy — immediate recall.

## Consolidation view

Keep this view intentionally simple:

- Deck selector and card count.
- Search across simplified Chinese, traditional Chinese, pinyin, and translation. Pinyin search is case- and tone-insensitive: unaccented input such as `xue xi` matches `xué xí`, and `lü`, `lv`, and `lu:` normalize equivalently.
- Optional filter for confidence `1`–`4` and “Not rated.”
- Table columns: characters, pinyin, translation, and confidence.
- No sessions, dates, charts, streaks, aggregate dashboard, or review-history timeline.

## Deck import and management

- Default decks are loaded from version-controlled static JSON files.
- The first release generates and ships three clearly labeled starter decks:
  - **Chinese Basics** — approximately 15 common words and short everyday sentences.
  - **Job Interview Essentials** — approximately 20 questions and reusable answer phrases covering introductions, experience, strengths, weaknesses, motivation, and availability.
  - **Software Engineering Interview** — approximately 20 terms and sentences covering responsibilities, backend/frontend work, APIs, databases, cloud infrastructure, debugging, teamwork, and project examples.
- Starter content includes simplified Chinese, traditional Chinese when different, tone-marked pinyin, and natural English. The builder performs a deliberate language-content review and verifies script variants and tone marks before release; no external reviewer is a release dependency. The UI describes it as starter practice material rather than authoritative interview advice.
- “Upload JSON” reads a local file with the browser File API.
- “Paste JSON” opens a dialog with a textarea and validation feedback.
- Both paths use the same schema parser and import transaction.
- A user-imported deck can be exported or deleted. Confirmed deletion also removes all confidence records for that deck; re-importing it starts unrated unless confidence is present in a backup.
- Bundled decks cannot be deleted, though their confidence can be reset.
- A global reset option clears imported decks and confidence only after explicit confirmation.

## Visual direction

- One consistent off-white theme, regardless of laptop or browser theme preference.
- Do not use `prefers-color-scheme` or automatically add/remove a dark-mode class.
- Warm off-white page background, white or lightly tinted cards, dark slate text, muted borders, and restrained blue accents.
- Large, highly legible Chinese characters are the primary visual focus in flashcard mode.
- Desktop layout may show a shortcut reference beside the card; narrow screens collapse controls below it.
- Respect `prefers-reduced-motion` for motion accessibility; this does not change colors or theme.

## Build and GitHub Pages deployment

- `npm run build` runs TypeScript checks and `vite build`.
- Production files are emitted to `dist/`.
- A GitHub Actions workflow installs dependencies, builds the app, and publishes `dist/` to GitHub Pages on pushes to `main`.
- When hosted at `https://<user>.github.io/my-chinese-not-good/`, Vite uses `/my-chinese-not-good/` as its base path.
- When the custom domain is enabled, the base path changes to `/`.
- The app avoids client-side URL routes, so direct navigation and refreshes require no rewrite configuration.
- Deployment documentation will include the GitHub Pages source setting, custom-domain transition, domain verification, DNS configuration, and HTTPS enforcement.

## Error handling and resilience

- Show a clear empty state when a deck contains no cards.
- Reject malformed, oversized, or schema-incompatible JSON before storage.
- Handle `localStorage` quota and access failures with a visible message rather than silently losing data.
- If persisted data cannot be parsed, preserve it where possible, ignore the invalid record, and offer a reset rather than crashing the app.
- Treat imported strings as text only; never render imported HTML.

## Accessibility

- All controls are reachable and operable by keyboard.
- Focus is visible and restored sensibly when dialogs close.
- Dialogs and tabs use accessible shadcn/Radix primitives.
- Confidence is conveyed by text and number, not color alone.
- Chinese text receives an appropriate CJK font fallback stack.
- The interface remains usable at narrow mobile widths even though hotkeys optimize desktop study.

## Testing scope

- Unit tests for JSON validation, replacement behavior, search, confidence persistence, and corrupt local data recovery.
- Component tests for reveal order, shortcut behavior, shortcut suppression inside inputs, confidence-and-advance, and deck switching.
- Production build test using the GitHub Pages repository base path.
- Manual keyboard pass for every shortcut and focus state.
- Manual persistence pass across reloads.
- Static deployment smoke test after GitHub Pages publishes.

## Decisions left to the builder

- Exact off-white, slate, and accent color tokens within the approved visual direction.
- Exact responsive breakpoints and table behavior on very narrow screens.
- Small wording refinements for validation and empty-state messages.
- The specific test runner and React testing utilities that best match the generated Vite setup.
