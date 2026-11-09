import { describe, expect, it } from "vitest"

import { createStudyOrder } from "./order"

describe("createStudyOrder", () => {
  it("keeps source order when shuffle is off", () => {
    expect(createStudyOrder(["a", "b", "c"], false, () => 0)).toEqual(["a", "b", "c"])
  })

  it("creates one deterministic Fisher-Yates permutation from the injected random source", () => {
    expect(createStudyOrder(["a", "b", "c", "d"], true, () => 0)).toEqual(["b", "c", "d", "a"])
  })
})
