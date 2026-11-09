import { describe, expect, it, vi } from "vitest"
import { readFile } from "node:fs/promises"
import { join } from "node:path"

import { loadBundledDecks } from "./loadBundledDecks"
import { sourceDeckSchema } from "./schema"

const deck = (id: string, name: string) => ({
  schemaVersion: 1,
  id,
  name,
  nativeLanguage: "en",
  cards: [{ id: `${id}-card`, kind: "word", simplified: "工作", pinyin: "gōng zuò", translation: "work" }],
})

function createFetcher() {
  const payloads: Record<string, unknown> = {
    "/decks/index.json": ["chinese-basics.json", "job-interview-essentials.json", "software-engineering-interview.json"],
    "/decks/chinese-basics.json": deck("chinese-basics", "Chinese Basics"),
    "/decks/job-interview-essentials.json": deck("job-interview-essentials", "Job Interview Essentials"),
    "/decks/software-engineering-interview.json": deck("software-engineering-interview", "Software Engineering Interview"),
  }

  return vi.fn(async (input: string | URL | Request) => {
    const value = payloads[String(input)]
    return new Response(JSON.stringify(value), { status: value ? 200 : 404 })
  }) as unknown as typeof fetch
}

describe("loadBundledDecks", () => {
  it("ships three schema-valid starter decks at the planned sizes", async () => {
    const filenames = [
      ["chinese-basics.json", 15],
      ["job-interview-essentials.json", 20],
      ["software-engineering-interview.json", 20],
    ] as const

    for (const [filename, expectedCount] of filenames) {
      const path = join(process.cwd(), "public", "decks", filename)
      const deck = sourceDeckSchema.parse(JSON.parse(await readFile(path, "utf8")))
      expect(deck.cards).toHaveLength(expectedCount)
      expect(deck.cards.every((card) => card.kind && card.pinyin && card.translation)).toBe(true)
    }
  })

  it("keeps traditional interview wording aligned with the shared pinyin", async () => {
    const path = join(process.cwd(), "public", "decks", "software-engineering-interview.json")
    const deck = sourceDeckSchema.parse(JSON.parse(await readFile(path, "utf8")))
    const byId = Object.fromEntries(deck.cards.map((card) => [card.id, card]))

    expect(byId["software-engineer"]?.traditional).toBe("軟件工程師")
    expect(byId.database?.traditional).toContain("訪問模式")
    expect(byId.database?.traditional).toContain("數據庫")
    expect(byId.performance?.traditional).toContain("優化性能")
  })

  it("loads and validates all three indexed starter decks", async () => {
    const decks = await loadBundledDecks(createFetcher(), "/")

    expect(decks.map((item) => item.id)).toEqual([
      "chinese-basics",
      "job-interview-essentials",
      "software-engineering-interview",
    ])
    expect(decks.every((item) => item.cards.length > 0)).toBe(true)
  })

  it("resolves the deck index beneath the Vite base path", async () => {
    const fetcher = createFetcher()

    await expect(loadBundledDecks(fetcher, "/my-chinese-not-good/")).rejects.toThrow()
    expect(fetcher).toHaveBeenCalledWith("/my-chinese-not-good/decks/index.json")
  })
})
