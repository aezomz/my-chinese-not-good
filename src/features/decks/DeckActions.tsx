import * as AlertDialog from "@radix-ui/react-alert-dialog"
import { Download, RotateCcw, Trash2 } from "lucide-react"
import { useState } from "react"

import { exportDeckBackup } from "./backup"
import type { DeckProgress } from "./progressRepository"
import type { Deck } from "./types"

interface Props {
  deck: Deck
  bundled: boolean
  progress: DeckProgress
  onDelete: () => void
  onResetConfidence: () => void
}

function downloadBackup(deck: Deck, progress: DeckProgress) {
  const blob = new Blob([exportDeckBackup(deck, progress)], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = `${deck.id}-backup.json`
  anchor.click()
  URL.revokeObjectURL(url)
}

export function DeckActions({ deck, bundled, progress, onDelete, onResetConfidence }: Props) {
  const [action, setAction] = useState<"delete" | "reset" | null>(null)
  const deleting = action === "delete"

  return (
    <>
      <div className="deck-actions">
        <button type="button" className="icon-button" aria-label={`Export ${deck.name}`} onClick={() => downloadBackup(deck, progress)}>
          <Download size={17} aria-hidden="true" />
        </button>
        <button type="button" className="icon-button" aria-label={`Reset confidence for ${deck.name}`} onClick={() => setAction("reset")}>
          <RotateCcw size={17} aria-hidden="true" />
        </button>
        {!bundled ? (
          <button type="button" className="icon-button danger" aria-label={`Delete ${deck.name}`} onClick={() => setAction("delete")}>
            <Trash2 size={17} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <AlertDialog.Root open={action !== null} onOpenChange={(open) => !open && setAction(null)}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="dialog-overlay" />
          <AlertDialog.Content className="dialog-content">
            <AlertDialog.Title>{deleting ? `Delete ${deck.name}?` : `Reset confidence for ${deck.name}?`}</AlertDialog.Title>
            <AlertDialog.Description>
              {deleting
                ? "This removes the imported deck and all of its confidence scores from this browser."
                : "This removes every confidence score for this deck from this browser."}
            </AlertDialog.Description>
            <div className="dialog-actions">
              <AlertDialog.Cancel className="secondary-button">Cancel</AlertDialog.Cancel>
              <AlertDialog.Action
                className={deleting ? "danger-button" : "primary-button"}
                onClick={() => deleting ? onDelete() : onResetConfidence()}
              >
                {deleting ? "Delete permanently" : "Reset confidence"}
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  )
}
