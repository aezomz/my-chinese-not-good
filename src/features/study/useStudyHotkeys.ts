import { useEffect } from "react"

import type { Confidence } from "../decks/types"

export interface StudyHotkeyActions {
  previous: () => void
  next: () => void
  togglePinyin: () => void
  toggleTranslation: () => void
  revealAll: () => void
  revealNext: () => void
  toggleShuffle: () => void
  toggleTraditional: () => void
  rate: (confidence: Confidence) => void
  showHelp: () => void
}

function ownsTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const editableRegion = target.closest('[contenteditable]:not([contenteditable="false"])')
  return Boolean(editableRegion) || target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
}

export function useStudyHotkeys(actions: StudyHotkeyActions, enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (ownsTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) return
      const key = event.key.toLocaleLowerCase("en")

      if (key === " ") {
        if (event.target instanceof HTMLElement && event.target.closest("button, a, [role='button']")) return
        event.preventDefault()
        actions.revealNext()
      } else if (key === "a") actions.previous()
      else if (key === "d") actions.next()
      else if (key === "w") actions.togglePinyin()
      else if (key === "e") actions.toggleTranslation()
      else if (key === "f") actions.revealAll()
      else if (key === "t") actions.toggleShuffle()
      else if (key === "r") actions.toggleTraditional()
      else if (key === "?") actions.showHelp()
      else if (["1", "2", "3", "4"].includes(key)) actions.rate(Number(key) as Confidence)
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [actions, enabled])
}
