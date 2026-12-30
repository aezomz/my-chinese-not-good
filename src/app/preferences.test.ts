import { beforeEach, describe, expect, it } from "vitest"
import { loadPreferences, PREFERENCES_KEY } from "./preferences"

describe("display preferences", () => {
  beforeEach(() => localStorage.clear())

  it("adds display defaults to preferences saved by older versions", () => {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify({ selectedDeckId: "interview", shuffled: true }))
    expect(loadPreferences(localStorage)).toEqual({ ok: true, value: {
      selectedDeckId: "interview", shuffled: true, fontSize: "medium", showTraditional: true,
    } })
  })

  it.each([{ fontSize: "giant" }, { showTraditional: "yes" }])("rejects malformed display preferences: %j", (invalid) => {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify({ selectedDeckId: null, shuffled: false, ...invalid }))
    expect(loadPreferences(localStorage).ok).toBe(false)
  })
})
