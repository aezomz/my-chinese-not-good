import { normalizeDeck } from "./normalize"
import { sourceDeckSchema } from "./schema"
import type { Deck } from "./types"

function joinBase(baseUrl: string, path: string): string {
  return `${baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`}${path.replace(/^\//, "")}`
}

async function readJson(fetcher: typeof fetch, url: string): Promise<unknown> {
  const response = await fetcher(url)
  if (!response.ok) throw new Error(`Unable to load bundled deck data from ${url}`)
  return response.json()
}

export async function loadBundledDecks(
  fetcher: typeof fetch = fetch,
  baseUrl: string = import.meta.env.BASE_URL,
): Promise<Deck[]> {
  const indexUrl = joinBase(baseUrl, "decks/index.json")
  const index = await readJson(fetcher, indexUrl)

  if (!Array.isArray(index) || !index.every((entry) => typeof entry === "string")) {
    throw new Error("Bundled deck index is invalid")
  }

  return Promise.all(
    index.map(async (filename) => {
      const value = await readJson(fetcher, joinBase(baseUrl, `decks/${filename}`))
      return normalizeDeck(sourceDeckSchema.parse(value))
    }),
  )
}
