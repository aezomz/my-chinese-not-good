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

  it("blocks writes to corrupt progress until explicit reset", () => {
    localStorage.setItem("mcng:v1:progress", "{")
    const repository = createProgressRepository(localStorage)

    expect(repository.set("deck", "card", 3)).toMatchObject({ ok: false })
    expect(localStorage.getItem("mcng:v1:progress")).toBe("{")
    expect(repository.reset()).toMatchObject({ ok: true })
    expect(repository.set("deck", "card", 3)).toMatchObject({ ok: true })
  })

  it.each(["constructor", "toString", "__proto__"])("treats %s as data rather than an inherited property", (id) => {
    const repository = createProgressRepository(localStorage)

    expect(repository.get(id)).toEqual({})
    expect(repository.set(id, id, 4)).toMatchObject({ ok: true })
    expect(repository.get(id)).toEqual({ [id]: 4 })
  })
})
