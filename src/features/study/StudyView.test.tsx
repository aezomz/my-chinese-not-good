import { render, screen } from "@testing-library/react"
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
