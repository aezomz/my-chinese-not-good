import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { normalizeDeck } from "../features/decks/normalize"
import { AppShell } from "./AppShell"
import { PREFERENCES_KEY } from "./preferences"

const interviewDeck = normalizeDeck({
  schemaVersion: 1,
  id: "interview",
  name: "Interview Chinese",
  cards: [{
    id: "experience",
    kind: "sentence",
    simplified: "我有五年的软件开发经验。",
    traditional: "我有五年的軟體開發經驗。",
    pinyin: "Wǒ yǒu wǔ nián de ruǎnjiàn kāifā jīngyàn.",
    translation: "I have five years of software development experience.",
  }],
})

describe("complete study flow", () => {
  beforeEach(() => localStorage.clear())

  it("persists a sentence confidence rating into consolidation across reloads", async () => {
    const user = userEvent.setup()
    const loadDecks = async () => [interviewDeck]
    const first = render(<AppShell storage={localStorage} loadDecks={loadDecks} />)

    expect(await screen.findByText(interviewDeck.cards[0]!.simplified)).toBeVisible()
    expect(screen.queryByText(interviewDeck.cards[0]!.pinyin)).not.toBeInTheDocument()
    await user.keyboard("f")
    expect(screen.getByText(interviewDeck.cards[0]!.pinyin)).toBeVisible()
    await user.keyboard("3")
    await user.click(screen.getByRole("tab", { name: "Consolidation" }))
    expect(screen.getByRole("cell", { name: "3 / 4" })).toBeVisible()

    first.unmount()
    render(<AppShell storage={localStorage} loadDecks={loadDecks} />)
    await screen.findByRole("heading", { name: "Study" })
    await user.click(screen.getByRole("tab", { name: "Consolidation" }))
    await waitFor(() => expect(screen.getByRole("cell", { name: "3 / 4" })).toBeVisible())
  })

  it("uses accessible names for deck action icons and restores focus after closing import", async () => {
    const user = userEvent.setup()
    render(<AppShell initialView="decks" storage={localStorage} loadDecks={async () => [interviewDeck]} />)
    const importButton = await screen.findByRole("button", { name: "Import JSON" })
    expect(screen.getByRole("button", { name: "Export Interview Chinese" })).toBeVisible()
    expect(screen.getByRole("button", { name: "Reset confidence for Interview Chinese" })).toBeVisible()
    await user.click(importButton)
    await user.click(screen.getByRole("button", { name: "Close import dialog" }))
    expect(importButton).toHaveFocus()
  })

  it("preserves corrupt preferences until the learner explicitly resets local data", async () => {
    const user = userEvent.setup()
    localStorage.setItem(PREFERENCES_KEY, "{")

    render(<AppShell storage={localStorage} loadDecks={async () => [interviewDeck]} />)

    expect(await screen.findByRole("alert")).toHaveTextContent("corrupt")
    await screen.findByText(interviewDeck.cards[0]!.simplified)
    expect(localStorage.getItem(PREFERENCES_KEY)).toBe("{")

    await user.click(screen.getByRole("button", { name: "Reset local data" }))
    await waitFor(() => expect(localStorage.getItem(PREFERENCES_KEY)).not.toBe("{"))
  })
})
