import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { createDeckRepository } from "./deckRepository"
import { DecksView } from "./DecksView"
import { normalizeDeck } from "./normalize"
import { createProgressRepository } from "./progressRepository"

const makeDeck = (id: string, name: string) =>
  normalizeDeck({
    schemaVersion: 1,
    id,
    name,
    cards: [{ id: "card", simplified: "学习", pinyin: "xué xí", translation: "study" }],
  })

describe("DecksView", () => {
  beforeEach(() => localStorage.clear())

  it("labels bundled and imported decks and selects either one", async () => {
    const user = userEvent.setup()
    const deckRepository = createDeckRepository(localStorage)
    const progressRepository = createProgressRepository(localStorage)
    deckRepository.replace(makeDeck("mine", "My deck"), new Set())
    const onSelectDeck = vi.fn()

    render(
      <DecksView
        bundledDecks={[makeDeck("basic", "Chinese Basics")]}
        deckRepository={deckRepository}
        progressRepository={progressRepository}
        onSelectDeck={onSelectDeck}
      />,
    )

    expect(screen.getByText("Bundled")).toBeVisible()
    expect(screen.getByText("Imported")).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Study My deck" }))
    expect(onSelectDeck).toHaveBeenCalledWith("mine")
  })

  it("requires confirmation before deleting a user deck and its confidence", async () => {
    const user = userEvent.setup()
    const deckRepository = createDeckRepository(localStorage)
    const progressRepository = createProgressRepository(localStorage)
    deckRepository.replace(makeDeck("mine", "My deck"), new Set())
    progressRepository.set("mine", "card", 4)

    render(
      <DecksView
        bundledDecks={[]}
        deckRepository={deckRepository}
        progressRepository={progressRepository}
        onSelectDeck={() => undefined}
      />,
    )

    await user.click(screen.getByRole("button", { name: "Delete My deck" }))
    expect(screen.getByRole("alertdialog", { name: "Delete My deck?" })).toBeVisible()
    expect(deckRepository.list()).toHaveLength(1)
    await user.click(screen.getByRole("button", { name: "Delete permanently" }))
    expect(deckRepository.list()).toEqual([])
    expect(progressRepository.get("mine")).toEqual({})
  })
})
