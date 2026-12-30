# My Chinese Is Not Good

Chinese flashcards and a free-text reader for vocabulary and job interview practice.

**[Open the app](https://aezomz.github.io/my-chinese-not-good/)**

- Study bundled classes or import your own JSON by upload or paste.
- Reveal pinyin and English, listen in Mandarin, and rate your confidence.
- Switch decks, adjust font size, and hide the extra Traditional Chinese line.
- Paste a passage into **Read text** for pinyin beneath each character and on-device English translation.

Decks, confidence scores, and preferences stay in your browser's localStorage. Pasted reader text stays in memory and is not saved. Voice playback requires a local Mandarin voice. Translation requires a browser supporting the on-device Translator API and may download a language model on first use.

## Run locally

Install Node.js 22.12 or later and [just](https://just.systems/), then run:

```sh
just install
just start
```

Open http://127.0.0.1:5173/my-chinese-not-good/.

```sh
just check           # Tests, production build, and artifact verification
just preview         # Compile and preview the GitHub Pages build
just compile-domain  # Build for a custom domain at /
just                 # List all commands
```

Without just, use `npm ci`, `npm run dev`, `npm test`, and `npm run build:pages`.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| A / D | Previous / next card |
| Space | Reveal next field |
| W / E | Toggle pinyin / English |
| F | Reveal all answers |
| R | Toggle Traditional Chinese |
| T | Shuffle |
| 1–4 | Rate confidence |
| ? | Show shortcut help |

Shortcuts pause while typing in a field.

## Deployment

Pushes to `main` run tests, build the static site, and deploy it through GitHub Actions to GitHub Pages. See [deployment details](docs/deployment.md) for custom-domain setup. Export your decks before switching to a different domain: localStorage belongs to each origin and does not transfer automatically.
