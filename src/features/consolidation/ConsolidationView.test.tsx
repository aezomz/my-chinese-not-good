import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { normalizeDeck } from "../decks/normalize"
import { ConsolidationView } from "./ConsolidationView"

const deck = normalizeDeck({
  schemaVersion: 1,
  id: "class-one",
  name: "Class One",
  cards: [
    { id: "study", simplified: "学习", traditional: "學習", pinyin: "xué xí", translation: "to study" },
    { id: "work", simplified: "工作", pinyin: "gōng zuò", translation: "work" },
  ],
})

describe("ConsolidationView", () => {
  it("shows vocabulary and confidence without session metrics", () => {
    render(<ConsolidationView deck={deck} decks={[deck]} progress={{ study: 3 }} onSelectDeck={vi.fn()} />)
    expect(screen.getByRole("heading", { name: "Consolidation" })).toBeVisible()
    expect(screen.getByText("2 cards")).toBeVisible()
    expect(screen.getByRole("cell", { name: "3 / 4" })).toBeVisible()
    expect(screen.getByRole("cell", { name: "Not rated" })).toBeVisible()
    expect(screen.queryByText(/session|streak|today/i)).not.toBeInTheDocument()
  })

  it("filters the visible rows by tone-insensitive pinyin and confidence", async () => {
    const user = userEvent.setup()
    render(<ConsolidationView deck={deck} decks={[deck]} progress={{ study: 3 }} onSelectDeck={vi.fn()} />)
    await user.type(screen.getByRole("searchbox"), "xue xi")
    expect(screen.getByRole("cell", { name: /学习/ })).toBeVisible()
    expect(screen.queryByRole("cell", { name: /工作/ })).not.toBeInTheDocument()
    await user.clear(screen.getByRole("searchbox"))
    await user.selectOptions(screen.getByLabelText("Confidence"), "unrated")
    expect(screen.queryByRole("cell", { name: /学习/ })).not.toBeInTheDocument()
    expect(screen.getByRole("cell", { name: /工作/ })).toBeVisible()
  })
})
