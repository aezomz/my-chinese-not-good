import { disambiguateId, generatedCardId, generatedDeckId } from "./ids"
import type { Card, CardKind, Deck, SourceDeck } from "./types"

const sentencePunctuation = /[。！？；.!?;]/u

function inferKind(simplified: string): CardKind {
  const hanCharacters = simplified.match(/\p{Script=Han}/gu)?.length ?? 0
  return sentencePunctuation.test(simplified) || hanCharacters > 8 ? "sentence" : "word"
}

export function normalizeDeck(source: SourceDeck): Deck {
  const nativeLanguage = source.nativeLanguage?.trim() || "en"
  const usedIds = new Set<string>()

  const cards: Card[] = source.cards.map((sourceCard) => {
    const normalizedText = {
      simplified: sourceCard.simplified.trim(),
      traditional: sourceCard.traditional?.trim() || undefined,
      pinyin: sourceCard.pinyin.trim(),
      translation: sourceCard.translation.trim(),
    }
    const baseId = sourceCard.id?.trim() || generatedCardId(normalizedText)
    const identity = JSON.stringify(normalizedText)
    let id = baseId
    let attempt = 1

    while (usedIds.has(id)) {
      id = disambiguateId(baseId, `${identity}\u0000${attempt}`)
      attempt += 1
    }
    usedIds.add(id)

    return {
      id,
      kind: sourceCard.kind ?? inferKind(normalizedText.simplified),
      ...normalizedText,
    }
  })

  return {
    schemaVersion: 1,
    id: source.id?.trim() || generatedDeckId(source.name, nativeLanguage),
    name: source.name.trim(),
    nativeLanguage,
    cards,
  }
}
