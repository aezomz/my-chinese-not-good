import { z } from "zod"

import { readJson, removeStoredValue, storageFailure, writeJson, type StorageError, type StorageResult } from "../../shared/storage"
import { normalizeDeck } from "./normalize"
import { sourceDeckSchema } from "./schema"
import type { Deck } from "./types"

export const DECKS_KEY = "mcng:v1:decks"

export interface DeckRepository {
  list(): Deck[]
  replace(deck: Deck, bundledIds: Set<string>): StorageResult<Deck>
  remove(deckId: string): StorageResult<void>
  reset(): StorageResult<void>
  replaceAll(decks: Deck[]): StorageResult<void>
  lastError(): StorageError | null
}

export function createDeckRepository(storage: Storage): DeckRepository {
  const loaded = readJson<unknown>(storage, DECKS_KEY, [])
  let error: StorageError | null = loaded.ok ? null : loaded.error
  let decks: Deck[] = []

  if (loaded.ok) {
    const parsed = z.array(sourceDeckSchema).safeParse(loaded.value)
    if (parsed.success) {
      decks = parsed.data.map(normalizeDeck)
    } else {
      error = { kind: "corrupt", message: "Stored decks do not match the supported schema.", cause: parsed.error }
    }
  }

  const replaceAll = (next: Deck[]): StorageResult<void> => {
    if (error) return { ok: false, error }
    const result = next.length === 0
      ? removeStoredValue(storage, DECKS_KEY)
      : writeJson(storage, DECKS_KEY, next)
    if (result.ok) {
      decks = structuredClone(next)
      error = null
    } else {
      error = result.error
    }
    return result
  }

  return {
    list: () => structuredClone(decks),
    replace: (deck, bundledIds) => {
      if (bundledIds.has(deck.id)) {
        return storageFailure("conflict", `A bundled deck already uses the id “${deck.id}”.`)
      }
      const next = decks.filter((item) => item.id !== deck.id)
      next.push(deck)
      const result = replaceAll(next)
      return result.ok ? { ok: true, value: structuredClone(deck) } : result
    },
    remove: (deckId) => replaceAll(decks.filter((deck) => deck.id !== deckId)),
    reset: () => {
      const result = removeStoredValue(storage, DECKS_KEY)
      if (result.ok) {
        decks = []
        error = null
      } else {
        error = result.error
      }
      return result
    },
    replaceAll,
    lastError: () => error,
  }
}
