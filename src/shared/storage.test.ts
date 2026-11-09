import { beforeEach, describe, expect, it } from "vitest"

import { readJson, writeJson } from "./storage"

function throwingStorage(name: string): Storage {
  const error = new DOMException("blocked", name)
  return {
    getItem: () => null,
    setItem: () => { throw error },
    removeItem: () => { throw error },
    clear: () => { throw error },
    key: () => null,
    length: 0,
  }
}

describe("safe JSON storage", () => {
  beforeEach(() => localStorage.clear())

  it.each(["SecurityError", "QuotaExceededError"])("returns a visible error for %s", (name) => {
    expect(writeJson(throwingStorage(name), "key", {})).toMatchObject({
      ok: false,
      error: { kind: name === "QuotaExceededError" ? "quota" : "unavailable" },
    })
  })

  it("preserves corrupt JSON and returns an error", () => {
    localStorage.setItem("mcng:v1:decks", "{")

    expect(readJson(localStorage, "mcng:v1:decks", [])).toMatchObject({ ok: false, error: { kind: "corrupt" } })
    expect(localStorage.getItem("mcng:v1:decks")).toBe("{")
  })

  it("returns the fallback when the key is missing", () => {
    expect(readJson(localStorage, "missing", ["fallback"])).toEqual({ ok: true, value: ["fallback"] })
  })
})
