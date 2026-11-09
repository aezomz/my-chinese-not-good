import { beforeEach, describe, expect, it } from "vitest"

import { exportDeckBackup, restoreBackup } from "./backup"
import { createDeckRepository } from "./deckRepository"
import { createProgressRepository } from "./progressRepository"
import { normalizeDeck } from "./normalize"
import { parseImportText, MAX_IMPORT_BYTES } from "./schema"
import type { DeckBackup } from "./types"

const normalized = (id: string, cardIds: string[]) =>
  normalizeDeck({
    schemaVersion: 1,
    id,
    name: id,
    cards: cardIds.map((cardId) => ({ id: cardId, simplified: cardId, pinyin: cardId, translation: cardId })),
  })

describe("deck backups", () => {
  beforeEach(() => localStorage.clear())

  it("exports a directly restorable versioned backup", () => {
    const parsed = JSON.parse(exportDeckBackup(normalized("mine", ["one"]), { one: 4 }))
    expect(parsed).toMatchObject({ schemaVersion: 1, type: "deck-backup", confidence: { one: 4 } })
  })

  it("replaces a user deck and its complete confidence map", () => {
    const decks = createDeckRepository(localStorage)
    const progress = createProgressRepository(localStorage)
    decks.replace(normalized("mine", ["one", "two"]), new Set())
    progress.replace("mine", { one: 1, two: 2 })
    const backup: DeckBackup = {
      schemaVersion: 1,
      type: "deck-backup",
      deck: normalized("mine", ["one"]),
      confidence: { one: 4 },
    }

    expect(restoreBackup(backup, [], decks, progress)).toMatchObject({ ok: true })
    expect(decks.list()[0]?.cards.map((card) => card.id)).toEqual(["one"])
    expect(progress.get("mine")).toEqual({ one: 4 })
  })

  it("restores only matching confidence onto a bundled deck", () => {
    const bundled = normalized("bundled", ["one", "two"])
    const decks = createDeckRepository(localStorage)
    const progress = createProgressRepository(localStorage)
    const backup: DeckBackup = {
      schemaVersion: 1,
      type: "deck-backup",
      deck: bundled,
      confidence: { one: 3 },
    }

    expect(restoreBackup(backup, [bundled], decks, progress)).toMatchObject({ ok: true })
    expect(decks.list()).toEqual([])
    expect(progress.get("bundled")).toEqual({ one: 3 })
  })

  it("rejects backup confidence for unknown card ids without changing state", () => {
    const bundled = normalized("bundled", ["one"])
    const decks = createDeckRepository(localStorage)
    const progress = createProgressRepository(localStorage)
    progress.replace("bundled", { one: 2 })
    const backup: DeckBackup = {
      schemaVersion: 1,
      type: "deck-backup",
      deck: bundled,
      confidence: { missing: 4 },
    }

    expect(restoreBackup(backup, [bundled], decks, progress)).toMatchObject({ ok: false })
    expect(progress.get("bundled")).toEqual({ one: 2 })
  })

  it("can restore a backup produced from a valid near-limit deck import", () => {
    const cards = Array.from({ length: 4000 }, (_, index) => ({
      id: `c${index}`,
      simplified: "学习",
      pinyin: "xué xí",
      translation: `${index}-${"x".repeat(170)}`,
    }))
    const sourceText = JSON.stringify({ schemaVersion: 1, id: "large", name: "Large", cards })
    expect(new TextEncoder().encode(sourceText).byteLength).toBeLessThan(MAX_IMPORT_BYTES)
    const imported = parseImportText(sourceText)
    const backup = exportDeckBackup(normalizeDeck(imported.deck), {})
    expect(new TextEncoder().encode(backup).byteLength).toBeGreaterThan(MAX_IMPORT_BYTES)
    expect(() => parseImportText(backup)).not.toThrow()
  })
})
