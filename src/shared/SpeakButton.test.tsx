import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { SpeakButton } from "./SpeakButton"

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

function mockSpeech(localService = true) {
  const voice = { lang: "zh-CN", localService, name: "Mandarin" }
  const speech = { getVoices: () => [voice], addEventListener: vi.fn(), removeEventListener: vi.fn(), speak: vi.fn(), cancel: vi.fn() }
  vi.stubGlobal("speechSynthesis", speech)
  vi.stubGlobal("SpeechSynthesisUtterance", class { text: string; constructor(text: string) { this.text = text } })
  return { voice, speech }
}

describe("SpeakButton", () => {
  it("speaks in Mandarin, supports stop, and cancels when the card changes", async () => {
    const { speech, voice } = mockSpeech()
    const user = userEvent.setup()
    const view = render(<SpeakButton text="你好" />)
    await user.click(screen.getByRole("button", { name: "Listen" }))
    expect(speech.speak).toHaveBeenCalledWith(expect.objectContaining({ text: "你好", voice, lang: "zh-CN", rate: 0.85 }))
    await user.click(screen.getByRole("button", { name: "Stop" }))
    expect(screen.getByRole("button", { name: "Listen" })).toBeEnabled()
    await user.click(screen.getByRole("button", { name: "Listen" }))
    speech.cancel.mockClear()
    view.rerender(<SpeakButton text="工作" />)
    expect(speech.cancel).toHaveBeenCalledOnce()
    expect(screen.getByRole("button", { name: "Listen" })).toBeEnabled()
  })

  it("does not send text to a remote-only voice", () => {
    const { speech } = mockSpeech(false)
    render(<SpeakButton text="你好" />)
    expect(screen.getByRole("button", { name: "Listen" })).toBeDisabled()
    expect(screen.getByText(/Enable a local Mandarin voice/)).toBeVisible()
    expect(speech.speak).not.toHaveBeenCalled()
  })

  it("stops playback when its view becomes hidden", async () => {
    const { speech } = mockSpeech()
    const user = userEvent.setup()
    const view = render(<SpeakButton text="你好" />)
    await user.click(screen.getByRole("button", { name: "Listen" }))
    speech.cancel.mockClear()
    view.rerender(<SpeakButton text="你好" active={false} />)
    expect(speech.cancel).toHaveBeenCalledOnce()
  })
})
