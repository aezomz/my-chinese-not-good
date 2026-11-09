import { beforeEach, describe, expect, it } from "vitest"

import { createDeckRepository } from "./deckRepository"
import type { Deck } from "./types"

const deck = (id: string, cardIds = ["one"]): Deck => ({
  schemaVersion: 1,
  id,
  name: id,
  nativeLanguage: "en",
  cards: cardIds.map((cardId) => ({ id: cardId, kind: "word", simplified: cardId, pinyin: cardId, translation: cardId })),
})

describe("DeckRepository", () => {
  beforeEach(() => localStorage.clear())

  it("prevents a user deck from shadowing a bundled deck without changing storage", () => {
    const repository = createDeckRepository(localStorage)

    expect(repository.replace(deck("bundled"), new Set(["bundled"]))).toMatchObject({ ok: false })
    expect(repository.list()).toEqual([])
    expect(localStorage.getItem("mcng:v1:decks")).toBeNull()
  })

  it("replaces a user deck by id", () => {
    const repository = createDeckRepository(localStorage)
    repository.replace(deck("mine", ["old"]), new Set())

    expect(repository.replace(deck("mine", ["new"]), new Set())).toMatchObject({ ok: true })
    expect(repository.list()[0]?.cards.map((card) => card.id)).toEqual(["new"])
  })

  it("surfaces corrupt persisted data without deleting it", () => {
    localStorage.setItem("mcng:v1:decks", "{")
    const repository = createDeckRepository(localStorage)

    expect(repository.list()).toEqual([])
    expect(repository.lastError()).toMatchObject({ kind: "corrupt" })
    expect(localStorage.getItem("mcng:v1:decks")).toBe("{")
  })

  it("blocks writes to corrupt persisted data until explicit reset", () => {
    localStorage.setItem("mcng:v1:decks", "{")
    const repository = createDeckRepository(localStorage)

    expect(repository.replace(deck("mine"), new Set())).toMatchObject({ ok: false })
    expect(localStorage.getItem("mcng:v1:decks")).toBe("{")
    expect(repository.reset()).toMatchObject({ ok: true })
    expect(repository.replace(deck("mine"), new Set())).toMatchObject({ ok: true })
  })
})

export { deck }
