import * as Dialog from "@radix-ui/react-dialog"
import { useState, type RefObject } from "react"

import type { StorageResult } from "../../shared/storage"
import { MAX_BACKUP_BYTES } from "./schema"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImport: (text: string) => StorageResult<{ deckId: string }>
  returnFocusRef?: RefObject<HTMLElement | null>
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error ?? new Error("Unable to read the file."))
    reader.onload = () => resolve(String(reader.result ?? ""))
    reader.readAsText(file)
  })
}

export function ImportDeckDialog({ open, onOpenChange, onImport, returnFocusRef }: Props) {
  const [text, setText] = useState("")
  const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null)

  const submit = (value: string) => {
    const result = onImport(value)
    setMessage(result.ok
      ? { kind: "success", text: "Deck imported." }
      : { kind: "error", text: result.error.message })
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content
          className="dialog-content"
          aria-describedby="import-description"
          onCloseAutoFocus={(event) => {
            if (!returnFocusRef?.current) return
            event.preventDefault()
            returnFocusRef.current.focus()
          }}
        >
          <div className="dialog-heading">
            <div>
              <Dialog.Title>Import a deck</Dialog.Title>
              <Dialog.Description id="import-description">
                Upload a JSON file or paste the same JSON below. Nothing leaves this browser.
              </Dialog.Description>
            </div>
            <Dialog.Close className="icon-button" aria-label="Close import dialog">×</Dialog.Close>
          </div>

          <label className="field-label" htmlFor="deck-file">Upload JSON file</label>
          <input
            id="deck-file"
            type="file"
            accept="application/json,.json"
            onChange={async (event) => {
              const file = event.currentTarget.files?.[0]
              if (!file) return
              if (file.size > MAX_BACKUP_BYTES) {
                setMessage({ kind: "error", text: "This JSON file is too large. The maximum backup size is 4 MiB." })
                return
              }
              try {
                submit(await readFile(file))
              } catch (error) {
                setMessage({ kind: "error", text: error instanceof Error ? error.message : "Unable to read the file." })
              }
            }}
          />

          <div className="divider" aria-hidden="true"><span>or paste JSON</span></div>
          <label className="field-label" htmlFor="deck-json">Paste deck JSON</label>
          <textarea
            id="deck-json"
            className="json-input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={10}
            spellCheck={false}
          />

          {message ? (
            <p className={`form-message ${message.kind}`} role={message.kind === "error" ? "alert" : "status"}>
              {message.text}
            </p>
          ) : null}

          <div className="dialog-actions">
            <Dialog.Close className="secondary-button">Cancel</Dialog.Close>
            <button className="primary-button" type="button" onClick={() => submit(text)} disabled={!text.trim()}>
              Import pasted JSON
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
