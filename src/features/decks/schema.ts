import { z } from "zod"

import type { ImportPayload, SourceDeck } from "./types"

export const MAX_IMPORT_BYTES = 1024 * 1024
export const MAX_BACKUP_BYTES = 4 * 1024 * 1024
export const MAX_CARDS = 5000

const identifierSchema = z.string().trim().min(1).max(160)
const textSchema = z.string().trim().min(1).max(2000)

export const sourceCardSchema = z.object({
  id: identifierSchema.optional(),
  kind: z.enum(["word", "sentence"]).optional(),
  simplified: textSchema,
  traditional: z.string().trim().max(2000).optional(),
  pinyin: textSchema,
  translation: textSchema,
})

export const sourceDeckSchema: z.ZodType<SourceDeck> = z
  .object({
    schemaVersion: z.literal(1),
    id: identifierSchema.optional(),
    name: z.string().trim().min(1).max(120),
    nativeLanguage: z.string().trim().min(2).max(35).optional(),
    cards: z.array(sourceCardSchema).min(1).max(MAX_CARDS),
  })
  .superRefine((deck, context) => {
    const seen = new Set<string>()
    deck.cards.forEach((card, index) => {
      if (card.id && seen.has(card.id)) {
        context.addIssue({
          code: "custom",
          message: `Duplicate card id: ${card.id}`,
          path: ["cards", index, "id"],
        })
      }
      if (card.id) seen.add(card.id)
    })
  })

const confidenceSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)])

const backupSchema = z.object({
  schemaVersion: z.literal(1),
  type: z.literal("deck-backup"),
  deck: sourceDeckSchema,
  confidence: z.record(z.string(), confidenceSchema),
})

export function parseImportText(text: string): ImportPayload {
  if (!text.trim()) throw new Error("JSON input is empty")
  const byteLength = new TextEncoder().encode(text).byteLength
  if (byteLength > MAX_BACKUP_BYTES) {
    throw new Error("JSON input exceeds 4 MiB")
  }

  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error("Input is not valid JSON")
  }

  if (typeof value === "object" && value !== null && "type" in value && value.type === "deck-backup") {
    const backup = backupSchema.parse(value)
    return { type: "deck-backup", deck: backup.deck, confidence: backup.confidence }
  }

  if (byteLength > MAX_IMPORT_BYTES) throw new Error("Deck JSON exceeds 1 MiB")

  return { type: "deck", deck: sourceDeckSchema.parse(value) }
}
