import { useMemo, useReducer, useState } from "react"

import type { ProgressRepository } from "../decks/progressRepository"
import type { Confidence, Deck } from "../decks/types"
import { Flashcard } from "./Flashcard"
import { createStudySession, reduceStudySession, type StudyAction } from "./session"
import { ShortcutHelpDialog } from "./ShortcutHelpDialog"
import { useStudyHotkeys, type StudyHotkeyActions } from "./useStudyHotkeys"

interface Props {
  deck: Deck
  progressRepository: ProgressRepository
  initialShuffled?: boolean
  onShuffleChange?: (shuffled: boolean) => void
  hotkeysEnabled?: boolean
}

const confidenceLabels: Array<[Confidence, string]> = [[1, "Again"], [2, "Hard"], [3, "Good"], [4, "Easy"]]

export function StudyView({ deck, progressRepository, initialShuffled = false, onShuffleChange, hotkeysEnabled = true }: Props) {
  const [session, dispatch] = useReducer(reduceStudySession, deck, (value) => createStudySession(value, { shuffled: initialShuffled }))
  const [helpOpen, setHelpOpen] = useState(false)
  const [writeError, setWriteError] = useState<string | null>(null)
  const currentId = session.order[session.index]
  const card = deck.cards.find((item) => item.id === currentId)

  const act = (action: StudyAction) => dispatch(action)
  const rate = (confidence: Confidence) => {
    if (!card) return
    const result = progressRepository.set(deck.id, card.id, confidence)
    if (!result.ok) {
      setWriteError(result.error.message)
      return
    }
    setWriteError(null)
    act({ type: "rate", confidence })
  }
  const toggleShuffle = () => {
    onShuffleChange?.(!session.shuffled)
    act({ type: "toggle-shuffle" })
  }

  const actions = useMemo<StudyHotkeyActions>(() => ({
    previous: () => act({ type: "previous" }), next: () => act({ type: "next" }),
    togglePinyin: () => act({ type: "toggle-pinyin" }), toggleTranslation: () => act({ type: "toggle-translation" }),
    revealAll: () => act({ type: "reveal-all" }), revealNext: () => act({ type: "reveal-next" }),
    toggleShuffle, rate, showHelp: () => setHelpOpen(true),
  // Session state intentionally refreshes callbacks so rating and shuffle use the current card.
  }), [card, session.shuffled])
  useStudyHotkeys(actions, hotkeysEnabled && !helpOpen)

  if (!card) return <section className="empty-state"><h1>Study</h1><p>This deck has no cards.</p></section>

  return (
    <section className="study-view" aria-labelledby="study-heading">
      <div className="study-header">
        <div><p className="eyebrow">{deck.name}</p><h1 id="study-heading">Study</h1></div>
        <div className="study-status"><span>{session.index + 1} / {session.order.length}</span><button className="text-button" type="button" onClick={() => setHelpOpen(true)}>?</button></div>
      </div>
      <div className="study-layout">
        <Flashcard
          card={card}
          showPinyin={session.showPinyin}
          showTranslation={session.showTranslation}
          onTogglePinyin={() => act({ type: "toggle-pinyin" })}
          onToggleTranslation={() => act({ type: "toggle-translation" })}
          onRevealAll={() => act({ type: "reveal-all" })}
        />
        <aside className="shortcut-rail" aria-label="Study controls">
          <button type="button" onClick={() => act({ type: "previous" })}><kbd>A</kbd><span>Previous</span></button>
          <button type="button" onClick={() => act({ type: "next" })}><kbd>D</kbd><span>Next</span></button>
          <button type="button" aria-pressed={session.shuffled} onClick={toggleShuffle}><kbd>T</kbd><span>Shuffle</span></button>
          <button type="button" onClick={() => act({ type: "reveal-next" })}><kbd>Space</kbd><span>Reveal next</span></button>
        </aside>
      </div>
      {writeError ? <p className="error-banner" role="alert">{writeError}</p> : null}
      <div className="confidence-controls" aria-label="Rate confidence">
        {confidenceLabels.map(([confidence, label]) => <button key={confidence} type="button" onClick={() => rate(confidence)}><kbd>{confidence}</kbd><span>{label}</span></button>)}
      </div>
      <ShortcutHelpDialog open={helpOpen} onOpenChange={setHelpOpen} />
    </section>
  )
}
