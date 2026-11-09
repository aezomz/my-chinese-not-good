import type { StorageResult } from "../../shared/storage"
import type { DeckRepository } from "./deckRepository"
import type { ProgressRepository } from "./progressRepository"
import type { Deck } from "./types"

export function replaceImportedDeck(
  deck: Deck,
  bundledIds: Set<string>,
  decks: DeckRepository,
  progress: ProgressRepository,
): StorageResult<Deck> {
  const previousDecks = decks.list()
  const previousProgress = progress.all()
  const matchingCardIds = new Set(deck.cards.map((card) => card.id))
  const preserved = Object.fromEntries(
    Object.entries(progress.get(deck.id)).filter(([cardId]) => matchingCardIds.has(cardId)),
  )

  const deckResult = decks.replace(deck, bundledIds)
  if (!deckResult.ok) return deckResult

  const progressResult = progress.replace(deck.id, preserved)
  if (!progressResult.ok) {
    decks.replaceAll(previousDecks)
    progress.replaceAll(previousProgress)
    return progressResult
  }
  return deckResult
}

export function deleteImportedDeck(
  deckId: string,
  decks: DeckRepository,
  progress: ProgressRepository,
): StorageResult<void> {
  const previousDecks = decks.list()
  const previousProgress = progress.all()
  const deckResult = decks.remove(deckId)
  if (!deckResult.ok) return deckResult
  const progressResult = progress.removeDeck(deckId)
  if (!progressResult.ok) {
    decks.replaceAll(previousDecks)
    progress.replaceAll(previousProgress)
  }
  return progressResult
}
