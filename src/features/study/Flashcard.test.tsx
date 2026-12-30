import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import type { Card } from "../decks/types"
import { Flashcard } from "./Flashcard"

const card: Card = {
  id: "experience",
  kind: "sentence",
  simplified: "我有五年的软件开发经验。",
  traditional: "我有五年的軟體開發經驗。",
  pinyin: "Wǒ yǒu wǔ nián de ruǎnjiàn kāifā jīngyàn.",
  translation: "I have five years of software development experience.",
}

describe("Flashcard", () => {
  it("shows characters first and keeps pinyin and translation hidden", () => {
    render(<Flashcard card={card} showPinyin={false} showTranslation={false} onTogglePinyin={vi.fn()} onToggleTranslation={vi.fn()} onRevealAll={vi.fn()} />)
    expect(screen.getByText(card.simplified)).toBeVisible()
    expect(screen.getByText(card.traditional!)).toBeVisible()
    expect(screen.queryByText(card.pinyin)).not.toBeInTheDocument()
    expect(screen.queryByText(card.translation)).not.toBeInTheDocument()
    expect(screen.getByTestId("flashcard")).toHaveClass("sentence-card")
  })

  it("omits duplicate traditional text", () => {
    render(<Flashcard card={{ ...card, traditional: card.simplified }} showPinyin showTranslation onTogglePinyin={vi.fn()} onToggleTranslation={vi.fn()} onRevealAll={vi.fn()} />)
    expect(screen.getAllByText(card.simplified)).toHaveLength(1)
  })

  it("places the deck's supplied pinyin directly after each Chinese phrase", () => {
    render(<Flashcard card={card} showPinyin showTranslation onTogglePinyin={vi.fn()} onToggleTranslation={vi.fn()} onRevealAll={vi.fn()} />)
    expect(screen.getByText(card.simplified).nextElementSibling).toHaveTextContent(card.pinyin)
    expect(screen.getByText(card.traditional!).nextElementSibling).toHaveTextContent(card.pinyin)
  })
})
