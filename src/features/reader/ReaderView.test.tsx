import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { ReaderView } from "./ReaderView"

afterEach(() => vi.unstubAllGlobals())

describe("ReaderView", () => {
  it("aligns pinyin per character and preserves mixed text, punctuation, and line breaks", async () => {
    const user = userEvent.setup()
    render(<ReaderView />)
    await user.click(screen.getByRole("textbox", { name: "Chinese text" }))
    await user.paste("你好，world!\n學習中文。")
    const passage = screen.getByLabelText("Chinese text with pinyin")
    expect(passage.querySelectorAll("ruby")).toHaveLength(6)
    expect(within(passage).getByText("nǐ")).toBeVisible()
    expect(within(passage).getByText("hǎo")).toBeVisible()
    expect(within(passage).getByText("xué")).toBeVisible()
    const plain = Array.from(passage.childNodes).map((node) => node.nodeName === "RUBY" ? node.firstChild?.textContent : node.textContent).join("")
    expect(plain).toBe("你好，world!\n學習中文。")
  })

  it("shows a useful fallback when on-device translation is unavailable", async () => {
    vi.stubGlobal("Translator", undefined)
    const user = userEvent.setup()
    render(<ReaderView />)
    await user.type(screen.getByRole("textbox", { name: "Chinese text" }), "你好")
    await user.click(screen.getByRole("button", { name: "Translate to English" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("English translation is unavailable")
    expect(screen.getByText("nǐ")).toBeVisible()
  })

  it("renders English below the passage and clears it when the input changes", async () => {
    const destroy = vi.fn()
    const translate = vi.fn().mockResolvedValue("Hello")
    const create = vi.fn().mockResolvedValue({ translate, destroy })
    vi.stubGlobal("Translator", { create })
    const user = userEvent.setup()
    render(<ReaderView />)
    const input = screen.getByRole("textbox", { name: "Chinese text" })
    await user.type(input, "你好")
    await user.click(screen.getByRole("button", { name: "Translate to English" }))
    expect(await screen.findByText("Hello")).toBeVisible()
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ sourceLanguage: "zh", targetLanguage: "en" }))
    expect(translate).toHaveBeenCalledWith("你好")
    expect(destroy).toHaveBeenCalledOnce()
    await user.clear(input)
    expect(screen.queryByText("Hello")).not.toBeInTheDocument()
  })

  it("discards translation results if the learner edits while translation is pending", async () => {
    let finish!: (text: string) => void
    const destroy = vi.fn()
    vi.stubGlobal("Translator", { create: vi.fn().mockResolvedValue({ translate: () => new Promise<string>((resolve) => { finish = resolve }), destroy }) })
    const user = userEvent.setup()
    render(<ReaderView />)
    const input = screen.getByRole("textbox", { name: "Chinese text" })
    await user.type(input, "你好")
    await user.click(screen.getByRole("button", { name: "Translate to English" }))
    await user.clear(input)
    await user.type(input, "工作")
    await act(async () => { finish("Hello") })
    expect(screen.queryByText("Hello")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Translate to English" })).toBeEnabled()
    expect(destroy).toHaveBeenCalledOnce()
  })
})
