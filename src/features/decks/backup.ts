import { storageFailure, type StorageResult } from "../../shared/storage"
import type { DeckRepository } from "./deckRepository"
import { normalizeDeck } from "./normalize"
import type { DeckProgress, ProgressRepository } from "./progressRepository"
import type { Deck, DeckBackup } from "./types"

export function exportDeckBackup(deck: Deck, progress: DeckProgress): string {
  return JSON.stringify({ schemaVersion: 1, type: "deck-backup", deck, confidence: progress }, null, 2)
}

function confidenceMatches(deck: Deck, confidence: DeckProgress): boolean {
  const ids = new Set(deck.cards.map((card) => card.id))
  return Object.keys(confidence).every((cardId) => ids.has(cardId))
}

export function restoreBackup(
  payload: DeckBackup,
  bundled: Deck[],
  decks: DeckRepository,
  progress: ProgressRepository,
): StorageResult<void> {
  const deck = normalizeDeck(payload.deck)
  if (!confidenceMatches(deck, payload.confidence)) {
    return storageFailure("validation", "Backup confidence refers to a card that is not in the deck.")
  }

  const bundledDeck = bundled.find((item) => item.id === deck.id)
  if (bundledDeck) {
    if (!confidenceMatches(bundledDeck, payload.confidence)) {
      return storageFailure("validation", "Backup confidence does not match the bundled deck.")
    }
    return progress.replace(bundledDeck.id, payload.confidence)
  }

  const previousDecks = decks.list()
  const previousProgress = progress.all()
  const deckResult = decks.replace(deck, new Set(bundled.map((item) => item.id)))
  if (!deckResult.ok) return deckResult
  const progressResult = progress.replace(deck.id, payload.confidence)
  if (!progressResult.ok) {
    decks.replaceAll(previousDecks)
    progress.replaceAll(previousProgress)
    return progressResult
  }
  return { ok: true, value: undefined }
}
