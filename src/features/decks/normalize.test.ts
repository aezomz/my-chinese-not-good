import { describe, expect, it } from "vitest"

import type { SourceDeck } from "./types"
import { generatedCardId } from "./ids"
import { normalizeDeck } from "./normalize"

describe("normalizeDeck", () => {
  it("infers sentence cards and deterministic IDs", () => {
    const source: SourceDeck = {
      schemaVersion: 1,
      name: "Interview",
      cards: [
        {
          simplified: "我有五年的软件开发经验。",
          pinyin: "Wǒ yǒu wǔ nián de ruǎnjiàn kāifā jīngyàn.",
          translation: "I have five years of software development experience.",
        },
      ],
    }

    const first = normalizeDeck(source)
    const second = normalizeDeck(source)

    expect(first).toEqual(second)
    expect(first.cards[0]?.kind).toBe("sentence")
    expect(first.id).toBeTruthy()
    expect(first.cards[0]?.id).toBeTruthy()
  })

  it("assigns different deterministic IDs to colliding slugs", () => {
    const source: SourceDeck = {
      schemaVersion: 1,
      name: "Collision deck",
      cards: [
        { simplified: "你好", pinyin: "nǐ hǎo", translation: "hello" },
        { simplified: "你好", pinyin: "nǐ hǎo", translation: "how are you" },
      ],
    }

    const ids = normalizeDeck(source).cards.map((card) => card.id)

    expect(new Set(ids).size).toBe(2)
    expect(ids).toEqual(normalizeDeck(source).cards.map((card) => card.id))
  })

  it("preserves a supplied card kind and omits blank traditional text", () => {
    const source: SourceDeck = {
      schemaVersion: 1,
      name: "Words",
      cards: [
        { kind: "word", simplified: "工作", traditional: " ", pinyin: "gōng zuò", translation: "work" },
      ],
    }

    expect(normalizeDeck(source).cards[0]).toMatchObject({ kind: "word", traditional: undefined })
  })

  it("reserves explicit ids before assigning generated ids regardless of card order", () => {
    const generatedCard = { simplified: "学习", pinyin: "xué xí", translation: "study" }
    const explicitCard = { id: generatedCardId(generatedCard), simplified: "工作", pinyin: "gōng zuò", translation: "work" }
    const first = normalizeDeck({ schemaVersion: 1, name: "Stable", cards: [generatedCard, explicitCard] })
    const reordered = normalizeDeck({ schemaVersion: 1, name: "Stable", cards: [explicitCard, generatedCard] })

    expect(Object.fromEntries(first.cards.map((card) => [card.simplified, card.id])))
      .toEqual(Object.fromEntries(reordered.cards.map((card) => [card.simplified, card.id])))
    expect(first.cards[0]?.id).not.toBe(explicitCard.id)
  })
})
