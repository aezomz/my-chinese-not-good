import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { useStudyHotkeys, type StudyHotkeyActions } from "./useStudyHotkeys"

function Harness({ actions, enabled = true }: { actions: StudyHotkeyActions; enabled?: boolean }) {
  useStudyHotkeys(actions, enabled)
  return <><input aria-label="input" /><textarea aria-label="textarea" /><select aria-label="select"><option>one</option></select><div role="textbox" contentEditable aria-label="contenteditable" /><button type="button">Good</button></>
}

function actions() {
  return {
    previous: vi.fn(), next: vi.fn(), togglePinyin: vi.fn(), toggleTranslation: vi.fn(),
    revealAll: vi.fn(), revealNext: vi.fn(), toggleShuffle: vi.fn(), toggleTraditional: vi.fn(), rate: vi.fn(), showHelp: vi.fn(),
  }
}

describe("useStudyHotkeys", () => {
  it.each([
    ["a", "previous"], ["d", "next"], ["w", "togglePinyin"], ["e", "toggleTranslation"],
    ["f", "revealAll"], ["t", "toggleShuffle"], ["?", "showHelp"],
    ["r", "toggleTraditional"],
  ] as const)("%s triggers %s", (key, action) => {
    const callbacks = actions()
    render(<Harness actions={callbacks} />)
    fireEvent.keyDown(window, { key })
    expect(callbacks[action]).toHaveBeenCalledOnce()
  })

  it("maps Space to reveal-next and 1-4 to confidence", () => {
    const callbacks = actions()
    render(<Harness actions={callbacks} />)
    fireEvent.keyDown(window, { key: " " })
    fireEvent.keyDown(window, { key: "3" })
    expect(callbacks.revealNext).toHaveBeenCalledOnce()
    expect(callbacks.rate).toHaveBeenCalledWith(3)
  })

  it.each(["input", "textarea", "select", "contenteditable"] as const)("does not fire shortcuts while %s owns focus", (label) => {
    const callbacks = actions()
    render(<Harness actions={callbacks} />)
    const target = screen.getByLabelText(label)
    target.focus()
    fireEvent.keyDown(target, { key: "a" })
    expect(callbacks.previous).not.toHaveBeenCalled()
  })

  it("prevents Space scrolling only while study hotkeys are enabled", () => {
    const callbacks = actions()
    const { rerender } = render(<Harness actions={callbacks} />)
    const activeEvent = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true })
    window.dispatchEvent(activeEvent)
    expect(activeEvent.defaultPrevented).toBe(true)
    rerender(<Harness actions={callbacks} enabled={false} />)
    const inactiveEvent = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true })
    window.dispatchEvent(inactiveEvent)
    expect(inactiveEvent.defaultPrevented).toBe(false)
  })

  it("lets a focused button own Space activation", () => {
    const callbacks = actions()
    render(<Harness actions={callbacks} />)
    const button = screen.getByRole("button", { name: "Good" })
    button.focus()
    const event = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true })
    button.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(false)
    expect(callbacks.revealNext).not.toHaveBeenCalled()
  })
})
