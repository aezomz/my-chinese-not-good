import { describe, expect, it, vi } from "vitest"

import { normalizeDeck } from "../decks/normalize"
import { createStudySession, reduceStudySession } from "./session"

const deck = normalizeDeck({
  schemaVersion: 1,
  id: "test",
  name: "Test",
  cards: ["a", "b", "c"].map((id) => ({ id, simplified: id, pinyin: id, translation: id })),
})

describe("study session", () => {
  it("wraps previous and next and hides revealed fields on navigation", () => {
    let state = createStudySession(deck, { shuffled: false })
    state = reduceStudySession(state, { type: "reveal-all" })
    state = reduceStudySession(state, { type: "previous" })
    expect(state.order[state.index]).toBe("c")
    expect(state).toMatchObject({ showPinyin: false, showTranslation: false })
    state = reduceStudySession(state, { type: "next" })
    expect(state.order[state.index]).toBe("a")
  })

  it("reveals pinyin then translation and reveal-all shows both", () => {
    let state = createStudySession(deck, { shuffled: false })
    state = reduceStudySession(state, { type: "reveal-next" })
    expect(state).toMatchObject({ showPinyin: true, showTranslation: false })
    state = reduceStudySession(state, { type: "reveal-next" })
    expect(state).toMatchObject({ showPinyin: true, showTranslation: true })
    state = createStudySession(deck, { shuffled: false })
    expect(reduceStudySession(state, { type: "reveal-all" })).toMatchObject({ showPinyin: true, showTranslation: true })
  })

  it("rating advances in the active order", () => {
    const state = createStudySession(deck, { shuffled: false })
    expect(reduceStudySession(state, { type: "rate", confidence: 3 }).order[1]).toBe("b")
    expect(reduceStudySession(state, { type: "rate", confidence: 3 }).index).toBe(1)
  })

  it("turning shuffle off restores source order around the current card", () => {
    vi.spyOn(Math, "random").mockReturnValue(0)
    let state = createStudySession(deck, { shuffled: true, random: () => 0 })
    state = reduceStudySession(state, { type: "next" })
    const current = state.order[state.index]
    state = reduceStudySession(state, { type: "toggle-shuffle" })
    expect(state.order).toEqual(["a", "b", "c"])
    expect(state.order[state.index]).toBe(current)
    vi.restoreAllMocks()
  })
})
