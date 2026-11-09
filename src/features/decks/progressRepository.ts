import { z } from "zod"

import { readJson, removeStoredValue, writeJson, type StorageError, type StorageResult } from "../../shared/storage"
import type { Confidence } from "./types"

export const PROGRESS_KEY = "mcng:v1:progress"
export type DeckProgress = Record<string, Confidence>
export type ProgressByDeck = Record<string, DeckProgress>

const confidenceSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)])
const progressSchema = z.record(z.string(), z.record(z.string(), confidenceSchema))

export interface ProgressRepository {
  get(deckId: string): DeckProgress
  set(deckId: string, cardId: string, confidence: Confidence): StorageResult<void>
  replace(deckId: string, progress: DeckProgress): StorageResult<void>
  removeDeck(deckId: string): StorageResult<void>
  reset(): StorageResult<void>
  replaceAll(progress: ProgressByDeck): StorageResult<void>
  all(): ProgressByDeck
  lastError(): StorageError | null
}

export function createProgressRepository(storage: Storage): ProgressRepository {
  const loaded = readJson<unknown>(storage, PROGRESS_KEY, {})
  let error: StorageError | null = loaded.ok ? null : loaded.error
  let progress: ProgressByDeck = {}

  if (loaded.ok) {
    const parsed = progressSchema.safeParse(loaded.value)
    if (parsed.success) progress = parsed.data
    else error = { kind: "corrupt", message: "Stored confidence data is corrupt.", cause: parsed.error }
  }

  const replaceAll = (next: ProgressByDeck): StorageResult<void> => {
    if (error) return { ok: false, error }
    const result = Object.keys(next).length === 0
      ? removeStoredValue(storage, PROGRESS_KEY)
      : writeJson(storage, PROGRESS_KEY, next)
    if (result.ok) {
      progress = structuredClone(next)
      error = null
    } else error = result.error
    return result
  }

  const getOwnDeck = (deckId: string): DeckProgress =>
    Object.hasOwn(progress, deckId) ? progress[deckId]! : {}

  return {
    get: (deckId) => structuredClone(getOwnDeck(deckId)),
    set: (deckId, cardId, confidence) =>
      replaceAll({ ...progress, [deckId]: { ...getOwnDeck(deckId), [cardId]: confidence } }),
    replace: (deckId, deckProgress) => replaceAll({ ...progress, [deckId]: structuredClone(deckProgress) }),
    removeDeck: (deckId) => {
      const next = { ...progress }
      delete next[deckId]
      return replaceAll(next)
    },
    reset: () => {
      const result = removeStoredValue(storage, PROGRESS_KEY)
      if (result.ok) {
        progress = {}
        error = null
      } else error = result.error
      return result
    },
    replaceAll,
    all: () => structuredClone(progress),
    lastError: () => error,
  }
}
