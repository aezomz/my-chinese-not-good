import { beforeEach, describe, expect, it } from "vitest"

import { createProgressRepository } from "./progressRepository"

describe("ProgressRepository", () => {
  beforeEach(() => localStorage.clear())

  it("sets confidence and removes all progress for a deck", () => {
    const repository = createProgressRepository(localStorage)

    expect(repository.set("deck", "card", 3)).toMatchObject({ ok: true })
    expect(repository.get("deck")).toEqual({ card: 3 })
    expect(repository.removeDeck("deck")).toMatchObject({ ok: true })
    expect(repository.get("deck")).toEqual({})
  })
})
