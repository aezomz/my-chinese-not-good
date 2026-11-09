import * as AlertDialog from "@radix-ui/react-alert-dialog"
import { Plus } from "lucide-react"
import { useMemo, useRef, useState } from "react"
import { z } from "zod"

import { storageFailure, type StorageResult } from "../../shared/storage"
import { restoreBackup } from "./backup"
import type { DeckRepository } from "./deckRepository"
import { deleteImportedDeck, replaceImportedDeck } from "./deckTransactions"
import { DeckActions } from "./DeckActions"
import { ImportDeckDialog } from "./ImportDeckDialog"
import { normalizeDeck } from "./normalize"
import type { ProgressRepository } from "./progressRepository"
import { parseImportText } from "./schema"
import type { Deck } from "./types"

interface Props {
  bundledDecks: Deck[]
  deckRepository: DeckRepository
  progressRepository: ProgressRepository
  onSelectDeck: (deckId: string) => void
}

export function DecksView({ bundledDecks, deckRepository, progressRepository, onSelectDeck }: Props) {
  const [importOpen, setImportOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [revision, setRevision] = useState(0)
  const importButtonRef = useRef<HTMLButtonElement>(null)
  const importedDecks = useMemo(() => deckRepository.list(), [deckRepository, revision])
  const bundledIds = useMemo(() => new Set(bundledDecks.map((deck) => deck.id)), [bundledDecks])

  const importText = (text: string): StorageResult<{ deckId: string }> => {
    try {
      const payload = parseImportText(text)
      if (payload.type === "deck-backup") {
        const normalized = normalizeDeck(payload.deck)
        if (deckRepository.list().some((item) => item.id === normalized.id) && !window.confirm(`Replace “${normalized.name}” and its confidence scores?`)) {
          return storageFailure("conflict", "Import cancelled.")
        }
        const result = restoreBackup(
          { schemaVersion: 1, type: "deck-backup", deck: payload.deck, confidence: payload.confidence },
          bundledDecks,
          deckRepository,
          progressRepository,
        )
        if (!result.ok) return result
        const deckId = normalized.id
        setRevision((value) => value + 1)
        return { ok: true, value: { deckId } }
      }

      const deck = normalizeDeck(payload.deck)
      if (deckRepository.list().some((item) => item.id === deck.id) && !window.confirm(`Replace “${deck.name}”?`)) {
        return storageFailure("conflict", "Import cancelled.")
      }
      const result = replaceImportedDeck(deck, bundledIds, deckRepository, progressRepository)
      if (!result.ok) return result
      setRevision((value) => value + 1)
      return { ok: true, value: { deckId: deck.id } }
    } catch (error) {
      const message = error instanceof z.ZodError
        ? error.issues.map((issue) => `${issue.path.join(".") || "deck"}: ${issue.message}`).join(" ")
        : error instanceof Error ? error.message : "Unable to import the deck."
      return storageFailure("validation", message, error)
    }
  }

  const renderDeck = (deck: Deck, bundled: boolean) => (
    <article className="deck-card" key={deck.id}>
      <div className="deck-card-main">
        <span className="source-badge">{bundled ? "Bundled" : "Imported"}</span>
        <h2>{deck.name}</h2>
        <p>{deck.cards.length} {deck.cards.length === 1 ? "card" : "cards"}</p>
      </div>
      <div className="deck-card-controls">
        <button type="button" className="secondary-button" onClick={() => onSelectDeck(deck.id)}>
          Study {deck.name}
        </button>
        <DeckActions
          deck={deck}
          bundled={bundled}
          progress={progressRepository.get(deck.id)}
          onResetConfidence={() => { progressRepository.removeDeck(deck.id); setRevision((value) => value + 1) }}
          onDelete={() => { deleteImportedDeck(deck.id, deckRepository, progressRepository); setRevision((value) => value + 1) }}
        />
      </div>
    </article>
  )

  return (
    <section className="feature-view" aria-labelledby="decks-heading">
      <div className="view-heading">
        <div>
          <p className="eyebrow">Stored only in this browser</p>
          <h1 id="decks-heading">Decks</h1>
        </div>
        <button ref={importButtonRef} type="button" className="primary-button" onClick={() => setImportOpen(true)}>
          <Plus size={18} aria-hidden="true" /> Import JSON
        </button>
      </div>

      {deckRepository.lastError() || progressRepository.lastError() ? (
        <p className="error-banner" role="alert">
          {deckRepository.lastError()?.message ?? progressRepository.lastError()?.message}
        </p>
      ) : null}

      <div className="deck-list">
        {bundledDecks.map((deck) => renderDeck(deck, true))}
        {importedDecks.map((deck) => renderDeck(deck, false))}
      </div>

      <button type="button" className="text-button danger" onClick={() => setResetOpen(true)}>Reset all local data</button>
      <ImportDeckDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onImport={importText}
        returnFocusRef={importButtonRef}
      />

      <AlertDialog.Root open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="dialog-overlay" />
          <AlertDialog.Content className="dialog-content">
            <AlertDialog.Title>Reset all local data?</AlertDialog.Title>
            <AlertDialog.Description>Imported decks and all confidence scores will be removed from this browser.</AlertDialog.Description>
            <div className="dialog-actions">
              <AlertDialog.Cancel className="secondary-button">Cancel</AlertDialog.Cancel>
              <AlertDialog.Action className="danger-button" onClick={() => {
                deckRepository.reset()
                progressRepository.reset()
                setRevision((value) => value + 1)
              }}>Reset local data</AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </section>
  )
}
