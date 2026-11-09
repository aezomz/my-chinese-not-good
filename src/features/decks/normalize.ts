import { disambiguateId, generatedCardId, generatedDeckId } from "./ids"
import type { Card, CardKind, Deck, SourceDeck } from "./types"

const sentencePunctuation = /[。！？；.!?;]/u

function inferKind(simplified: string): CardKind {
  const hanCharacters = simplified.match(/\p{Script=Han}/gu)?.length ?? 0
  return sentencePunctuation.test(simplified) || hanCharacters > 8 ? "sentence" : "word"
}

export function normalizeDeck(source: SourceDeck): Deck {
  const nativeLanguage = source.nativeLanguage?.trim() || "en"
  const prepared = source.cards.map((sourceCard, index) => {
    const text = {
      simplified: sourceCard.simplified.trim(),
      traditional: sourceCard.traditional?.trim() || undefined,
      pinyin: sourceCard.pinyin.trim(),
      translation: sourceCard.translation.trim(),
    }
    return {
      index,
      explicitId: sourceCard.id?.trim(),
      baseId: generatedCardId(text),
      identity: JSON.stringify(text),
      kind: sourceCard.kind ?? inferKind(text.simplified),
      text,
    }
  })

  const explicitIds = new Set(prepared.flatMap((card) => card.explicitId ? [card.explicitId] : []))
  const assigned = new Map<number, string>()
  const usedIds = new Set(explicitIds)
  prepared.filter((card) => card.explicitId).forEach((card) => assigned.set(card.index, card.explicitId!))

  const generated = prepared
    .filter((card) => !card.explicitId)
    .sort((left, right) => left.baseId.localeCompare(right.baseId) || left.identity.localeCompare(right.identity) || left.index - right.index)

  for (const card of generated) {
    let id = explicitIds.has(card.baseId) ? disambiguateId(card.baseId, card.identity) : card.baseId
    let attempt = 1
    while (usedIds.has(id)) {
      id = disambiguateId(card.baseId, `${card.identity}\u0000${attempt}`)
      attempt += 1
    }
    usedIds.add(id)
    assigned.set(card.index, id)
  }

  const cards: Card[] = prepared.map((card) => ({
    id: assigned.get(card.index)!,
    kind: card.kind,
    ...card.text,
  }))

  return {
    schemaVersion: 1,
    id: source.id?.trim() || generatedDeckId(source.name, nativeLanguage),
    name: source.name.trim(),
    nativeLanguage,
    cards,
  }
}
