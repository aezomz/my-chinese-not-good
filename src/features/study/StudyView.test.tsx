import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { createProgressRepository } from "../decks/progressRepository"
import { normalizeDeck } from "../decks/normalize"
import { StudyView } from "./StudyView"

const deck = normalizeDeck({
  schemaVersion: 1,
  id: "study",
  name: "Study",
  cards: [
    { id: "one", simplified: "一", pinyin: "yī", translation: "one" },
    { id: "two", simplified: "二", pinyin: "èr", translation: "two" },
  ],
})

describe("StudyView", () => {
  it("groups basic navigation beneath the words and keeps advanced controls in help", async () => {
    const user = userEvent.setup()
    render(<StudyView deck={deck} progressRepository={createProgressRepository(localStorage)} />)

    const navigation = within(screen.getByRole("group", { name: "Navigate cards" }))
    await user.click(navigation.getByRole("button", { name: /Reveal next/ }))
    expect(screen.getByText("yī")).toBeVisible()
    await user.click(navigation.getByRole("button", { name: /Next/ }))
    expect(screen.getByText("二")).toBeVisible()
    expect(screen.queryByText("yī")).not.toBeInTheDocument()
    await user.click(navigation.getByRole("button", { name: /Previous/ }))
    expect(screen.getByText("一")).toBeVisible()
    expect(screen.queryByRole("button", { name: /Shuffle/ })).not.toBeInTheDocument()

    await user.keyboard("?")
    const help = within(screen.getByRole("dialog", { name: "Keyboard shortcuts" }))
    expect(help.getByText("Toggle pinyin")).toBeVisible()
    const shuffle = help.getByRole("button", { name: "Shuffle off" })
    await user.click(shuffle)
    expect(shuffle).toHaveAttribute("aria-pressed", "true")
  })

  it("shows a write error and keeps the current card when rating cannot be saved", async () => {
    const user = userEvent.setup()
    const storage: Storage = {
      length: 0,
      clear: () => undefined,
      getItem: () => null,
      key: () => null,
      removeItem: () => undefined,
      setItem: () => { throw new DOMException("full", "QuotaExceededError") },
    }
    const repository = createProgressRepository(storage)
    render(<StudyView deck={deck} progressRepository={repository} />)

    await user.keyboard("3")

    expect(screen.getByRole("alert")).toHaveTextContent("storage is full")
    expect(screen.getByText("一")).toBeVisible()
  })
})
