import { beforeEach, describe, expect, it } from "vitest"

import { createDeckRepository } from "./deckRepository"
import { createProgressRepository } from "./progressRepository"
import { deleteImportedDeck, replaceImportedDeck } from "./deckTransactions"
import { normalizeDeck } from "./normalize"

const deck = (cardIds: string[]) =>
  normalizeDeck({
    schemaVersion: 1,
    id: "mine",
    name: "Mine",
    cards: cardIds.map((id) => ({ id, simplified: id, pinyin: id, translation: id })),
  })

describe("deck transactions", () => {
  beforeEach(() => localStorage.clear())

  it("preserves matching confidence and prunes orphaned scores on ordinary replacement", () => {
    const decks = createDeckRepository(localStorage)
    const progress = createProgressRepository(localStorage)
    decks.replace(deck(["keep", "remove"]), new Set())
    progress.replace("mine", { keep: 3, remove: 4 })

    expect(replaceImportedDeck(deck(["keep", "add"]), new Set(), decks, progress)).toMatchObject({ ok: true })
    expect(progress.get("mine")).toEqual({ keep: 3 })
  })

  it("confirmed deletion removes both the deck and its confidence", () => {
    const decks = createDeckRepository(localStorage)
    const progress = createProgressRepository(localStorage)
    decks.replace(deck(["one"]), new Set())
    progress.replace("mine", { one: 2 })

    expect(deleteImportedDeck("mine", decks, progress)).toMatchObject({ ok: true })
    expect(decks.list()).toEqual([])
    expect(progress.get("mine")).toEqual({})
  })

  it("restores absent storage keys when the second write fails", () => {
    const values = new Map<string, string>()
    let writes = 0
    const storage: Storage = {
      get length() { return values.size },
      clear: () => values.clear(),
      getItem: (key) => values.get(key) ?? null,
      key: (index) => [...values.keys()][index] ?? null,
      removeItem: (key) => { values.delete(key) },
      setItem: (key, value) => {
        writes += 1
        if (writes === 2) throw new DOMException("full", "QuotaExceededError")
        values.set(key, value)
      },
    }
    const decks = createDeckRepository(storage)
    const progress = createProgressRepository(storage)

    expect(replaceImportedDeck(deck(["one"]), new Set(), decks, progress)).toMatchObject({ ok: false })
    expect(storage.getItem("mcng:v1:decks")).toBeNull()
    expect(storage.getItem("mcng:v1:progress")).toBeNull()
  })
})
