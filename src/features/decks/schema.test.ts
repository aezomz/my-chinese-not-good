import { describe, expect, it } from "vitest"

import { parseImportText } from "./schema"

const validCard = {
  simplified: "学习",
  pinyin: "xué xí",
  translation: "to study",
}

const asDeck = (cards: unknown[]) =>
  JSON.stringify({ schemaVersion: 1, name: "Test deck", cards })

describe("parseImportText", () => {
  it.each([
    ["empty input", ""],
    ["non-JSON input", "not json"],
    ["oversized input", " ".repeat(1024 * 1024 + 1)],
    ["empty cards", asDeck([])],
    ["too many cards", asDeck(Array.from({ length: 5001 }, () => validCard))],
  ])("rejects %s without returning partial data", (_label, text) => {
    expect(() => parseImportText(text)).toThrow()
  })

  it("keeps markup as inert text", () => {
    const translation = "<img src=x onerror=alert(1)>"
    const result = parseImportText(asDeck([{ ...validCard, translation }]))

    expect(result.deck.cards[0]?.translation).toBe(translation)
  })

  it("accepts a versioned backup with confidence values", () => {
    const result = parseImportText(
      JSON.stringify({
        schemaVersion: 1,
        type: "deck-backup",
        deck: { schemaVersion: 1, id: "test", name: "Test", cards: [{ id: "study", ...validCard }] },
        confidence: { study: 3 },
      }),
    )

    expect(result).toMatchObject({ type: "deck-backup", confidence: { study: 3 } })
  })
})
