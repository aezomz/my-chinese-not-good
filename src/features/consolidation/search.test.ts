import { describe, expect, it } from "vitest"

import type { Card } from "../decks/types"
import { filterCards, normalizeSearchText } from "./search"

const card = (overrides: Partial<Card> = {}): Card => ({
  id: "study",
  kind: "word",
  simplified: "学习",
  traditional: "學習",
  pinyin: "xué xí",
  translation: "to study",
  ...overrides,
})

describe("consolidation search", () => {
  it.each([["xue xi", "xué xí"], ["lv", "lǜ"], ["lu:", "lǜ"]])("%s matches stored pinyin %s", (query, pinyin) => {
    expect(filterCards([card({ pinyin })], query, "all", {})).toHaveLength(1)
  })

  it.each(["学习", "學習", "STUDY"])("searches characters and English with %s", (query) => {
    expect(filterCards([card()], query, "all", {})).toHaveLength(1)
  })

  it("filters confidence 1-4 and unrated", () => {
    const cards = [card({ id: "rated" }), card({ id: "new", simplified: "工作" })]
    expect(filterCards(cards, "", 3, { rated: 3 })).toEqual([cards[0]])
    expect(filterCards(cards, "", "unrated", { rated: 3 })).toEqual([cards[1]])
  })

  it("preserves display text while normalizing search input", () => {
    const value = "LǙ"
    expect(normalizeSearchText(value)).toBe("lv")
    expect(value).toBe("LǙ")
  })
})
