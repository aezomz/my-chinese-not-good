import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { ImportDeckDialog } from "./ImportDeckDialog"

describe("ImportDeckDialog", () => {
  it("imports pasted JSON through the shared text callback", async () => {
    const user = userEvent.setup()
    const onImport = vi.fn(() => ({ ok: true as const, value: { deckId: "mine" } }))

    render(<ImportDeckDialog open onOpenChange={() => undefined} onImport={onImport} />)
    fireEvent.change(screen.getByLabelText("Paste deck JSON"), { target: { value: '{"schemaVersion":1}' } })
    await user.click(screen.getByRole("button", { name: "Import pasted JSON" }))

    expect(onImport).toHaveBeenCalledWith('{"schemaVersion":1}')
    expect(screen.getByText("Deck imported.")).toBeVisible()
  })

  it("imports an uploaded file through the same callback", async () => {
    const user = userEvent.setup()
    const onImport = vi.fn(() => ({ ok: true as const, value: { deckId: "mine" } }))
    const file = new File(['{"name":"Uploaded"}'], "deck.json", { type: "application/json" })

    render(<ImportDeckDialog open onOpenChange={() => undefined} onImport={onImport} />)
    await user.upload(screen.getByLabelText("Upload JSON file"), file)

    await waitFor(() => expect(onImport).toHaveBeenCalledWith('{"name":"Uploaded"}'))
  })

  it("shows an import error and does not claim success", async () => {
    const user = userEvent.setup()
    const onImport = vi.fn(() => ({
      ok: false as const,
      error: { kind: "validation" as const, message: "cards: Add at least one card." },
    }))

    render(<ImportDeckDialog open onOpenChange={() => undefined} onImport={onImport} />)
    fireEvent.change(screen.getByLabelText("Paste deck JSON"), { target: { value: "{}" } })
    await user.click(screen.getByRole("button", { name: "Import pasted JSON" }))

    expect(screen.getByRole("alert")).toHaveTextContent("cards: Add at least one card.")
    expect(screen.queryByText("Deck imported.")).not.toBeInTheDocument()
  })

  it("rejects an oversized upload before reading it into memory", async () => {
    const user = userEvent.setup()
    const readSpy = vi.spyOn(FileReader.prototype, "readAsText")
    const file = new File([new Uint8Array(5 * 1024 * 1024)], "huge.json", { type: "application/json" })

    render(<ImportDeckDialog open onOpenChange={() => undefined} onImport={vi.fn()} />)
    await user.upload(screen.getByLabelText("Upload JSON file"), file)

    expect(readSpy).not.toHaveBeenCalled()
    expect(screen.getByRole("alert")).toHaveTextContent("too large")
    readSpy.mockRestore()
  })
})
