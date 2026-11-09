import type { DeckProgress } from "../decks/progressRepository"
import type { Card, Confidence } from "../decks/types"

export type ConfidenceFilter = Confidence | "unrated" | "all"

export function normalizeSearchText(value: string): string {
  return value
    .toLocaleLowerCase("en")
    .replace(/u:/g, "v")
    .replace(/[üǖǘǚǜ]/g, "v")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .trim()
}

export function filterCards(
  cards: Card[],
  query: string,
  confidence: ConfidenceFilter,
  progress: DeckProgress,
): Card[] {
  const needle = normalizeSearchText(query)

  return cards.filter((card) => {
    const rating = Object.hasOwn(progress, card.id) ? progress[card.id] : undefined
    const confidenceMatches = confidence === "all"
      || (confidence === "unrated" ? rating === undefined : rating === confidence)
    if (!confidenceMatches) return false
    if (!needle) return true

    return [card.simplified, card.traditional ?? "", card.pinyin, card.translation]
      .some((value) => normalizeSearchText(value).includes(needle))
  })
}
