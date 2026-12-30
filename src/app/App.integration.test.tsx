import { render, screen, waitFor, within } from "@testing-library/react"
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

const twoCardDeck = normalizeDeck({
  schemaVersion: 1,
  id: "two-card",
  name: "Two cards",
  cards: [
    { id: "one", simplified: "一", pinyin: "yī", translation: "one" },
    { id: "two", simplified: "二", pinyin: "èr", translation: "two" },
  ],
})

describe("complete study flow", () => {
  beforeEach(() => localStorage.clear())

  it("remembers font size and the Traditional Chinese hotkey setting across reloads", async () => {
    const user = userEvent.setup()
    const loadDecks = async () => [interviewDeck]
    const first = render(<AppShell storage={localStorage} loadDecks={loadDecks} />)
    const size = await screen.findByRole("combobox", { name: "Font size" })
    expect(within(size).getAllByRole("option")).toHaveLength(4)
    await user.selectOptions(size, "small")
    // Leave the select so that the keyboard shortcut belongs to study again.
    await user.click(screen.getByRole("heading", { name: "Study" }))
    await user.keyboard("r")
    expect(screen.queryByText(interviewDeck.cards[0]!.traditional!)).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Traditional Chinese: off" })).toHaveAttribute("aria-pressed", "false")
    expect(document.querySelector(".app-shell")).toHaveAttribute("data-font-size", "small")
    await user.keyboard("f")
    expect(screen.queryByText(interviewDeck.cards[0]!.traditional!)).not.toBeInTheDocument()

    first.unmount()
    render(<AppShell storage={localStorage} loadDecks={loadDecks} />)
    expect(await screen.findByRole("combobox", { name: "Font size" })).toHaveValue("small")
    expect(screen.queryByText(interviewDeck.cards[0]!.traditional!)).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Traditional Chinese: off" }))
    expect(screen.getByText(interviewDeck.cards[0]!.traditional!)).toBeVisible()
    await user.keyboard("?")
    expect(screen.getByRole("dialog", { name: "Keyboard shortcuts" })).toHaveTextContent("Toggle Traditional Chinese")
  })

  it("switches decks directly from the study heading and remembers the selection", async () => {
    const user = userEvent.setup()
    const loadDecks = async () => [interviewDeck, twoCardDeck]
    const first = render(<AppShell storage={localStorage} loadDecks={loadDecks} />)
    const selector = await screen.findByRole("combobox", { name: "Study deck" })
    expect(within(selector).getAllByRole("option")).toHaveLength(2)
    await user.selectOptions(selector, twoCardDeck.id)
    const panel = within(screen.getByRole("tabpanel", { name: "Study" }))
    expect(panel.getByText("一")).toBeVisible()
    await user.click(panel.getByRole("button", { name: /Next/ }))
    expect(panel.getByText("二")).toBeVisible()
    await user.selectOptions(screen.getByRole("combobox", { name: "Study deck" }), interviewDeck.id)
    expect(panel.getByText(interviewDeck.cards[0]!.simplified)).toBeVisible()
    await user.selectOptions(screen.getByRole("combobox", { name: "Study deck" }), twoCardDeck.id)
    expect(panel.getByText("一")).toBeVisible()

    first.unmount()
    render(<AppShell storage={localStorage} loadDecks={loadDecks} />)
    await waitFor(() => expect(screen.getByRole("combobox", { name: "Study deck" })).toHaveValue(twoCardDeck.id))
  })

  it("persists a sentence confidence rating into consolidation across reloads", async () => {
    const user = userEvent.setup()
    const loadDecks = async () => [interviewDeck]
    const first = render(<AppShell storage={localStorage} loadDecks={loadDecks} />)

    const studyPanel = await screen.findByRole("tabpanel", { name: "Study" })
    expect(within(studyPanel).getByText(interviewDeck.cards[0]!.simplified)).toBeVisible()
    expect(within(studyPanel).queryByText(interviewDeck.cards[0]!.pinyin)).not.toBeInTheDocument()
    await user.keyboard("f")
    within(studyPanel).getAllByText(interviewDeck.cards[0]!.pinyin).forEach((item) => expect(item).toBeVisible())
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
    expect(screen.getByRole("alertdialog", { name: "Reset all local data?" })).toBeVisible()
    expect(localStorage.getItem(PREFERENCES_KEY)).toBe("{")
    await user.click(screen.getByRole("button", { name: "Reset everything" }))
    await waitFor(() => expect(localStorage.getItem(PREFERENCES_KEY)).not.toBe("{"))
  })

  it("preserves the current study card while switching views", async () => {
    const user = userEvent.setup()
    render(<AppShell storage={localStorage} loadDecks={async () => [twoCardDeck]} />)
    const studyPanel = await screen.findByRole("tabpanel", { name: "Study" })
    expect(within(studyPanel).getByText("一")).toBeVisible()
    await user.keyboard("d")
    expect(within(studyPanel).getByText("二")).toBeVisible()
    await user.click(screen.getByRole("tab", { name: "Consolidation" }))
    await user.click(screen.getByRole("tab", { name: "Study" }))
    expect(within(screen.getByRole("tabpanel", { name: "Study" })).getByText("二")).toBeVisible()
  })

  it("renders a recovery state when the browser blocks access to localStorage", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "localStorage")
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get: () => { throw new DOMException("blocked", "SecurityError") },
    })

    try {
      render(<AppShell loadDecks={async () => [interviewDeck]} />)
      expect(await screen.findByRole("alert")).toHaveTextContent("unavailable")
      expect(await screen.findByText(interviewDeck.cards[0]!.simplified)).toBeVisible()
    } finally {
      if (descriptor) Object.defineProperty(window, "localStorage", descriptor)
    }
  })
})
