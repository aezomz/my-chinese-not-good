import { useMemo, useReducer, useState } from "react"
import { FontSizeControl, type FontSize } from "../../shared/FontSizeControl"

import type { ProgressRepository } from "../decks/progressRepository"
import type { Confidence, Deck } from "../decks/types"
import { Flashcard } from "./Flashcard"
import { createStudySession, reduceStudySession, type StudyAction } from "./session"
import { ShortcutHelpDialog } from "./ShortcutHelpDialog"
import { useStudyHotkeys, type StudyHotkeyActions } from "./useStudyHotkeys"

interface Props {
  deck: Deck
  decks?: Deck[]
  onSelectDeck?: (deckId: string) => void
  progressRepository: ProgressRepository
  initialShuffled?: boolean
  onShuffleChange?: (shuffled: boolean) => void
  hotkeysEnabled?: boolean
  fontSize?: FontSize
  onFontSizeChange?: (size: FontSize) => void
  initialShowTraditional?: boolean
  onTraditionalChange?: (show: boolean) => void
}

const confidenceLabels: Array<[Confidence, string]> = [[1, "Again"], [2, "Hard"], [3, "Good"], [4, "Easy"]]

export function StudyView({ deck, decks = [deck], onSelectDeck, progressRepository, initialShuffled = false, onShuffleChange, hotkeysEnabled = true, fontSize = "medium", onFontSizeChange, initialShowTraditional = true, onTraditionalChange }: Props) {
  const [session, dispatch] = useReducer(reduceStudySession, deck, (value) => createStudySession(value, { shuffled: initialShuffled }))
  const [helpOpen, setHelpOpen] = useState(false)
  const [showTraditional, setShowTraditional] = useState(initialShowTraditional)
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
  const toggleTraditional = () => {
    setShowTraditional(!showTraditional)
    onTraditionalChange?.(!showTraditional)
  }

  const actions = useMemo<StudyHotkeyActions>(() => ({
    previous: () => act({ type: "previous" }), next: () => act({ type: "next" }),
    togglePinyin: () => act({ type: "toggle-pinyin" }), toggleTranslation: () => act({ type: "toggle-translation" }),
    revealAll: () => act({ type: "reveal-all" }), revealNext: () => act({ type: "reveal-next" }),
    toggleShuffle, toggleTraditional, rate, showHelp: () => setHelpOpen(true),
  // Session state intentionally refreshes callbacks so rating and shuffle use the current card.
  }), [card, session.shuffled, showTraditional])
  useStudyHotkeys(actions, hotkeysEnabled && !helpOpen)

  if (!card) return <section className="empty-state"><h1>Study</h1><p>This deck has no cards.</p></section>

  return (
    <section className="study-view" aria-labelledby="study-heading">
      <div className="study-header">
        <div className="study-title">
          <label className="study-deck-picker">Study deck
            <select value={deck.id} onChange={(event) => onSelectDeck?.(event.target.value)}>
              {decks.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.cards.length} cards</option>)}
            </select>
          </label>
          <h1 id="study-heading">Study</h1>
        </div>
        <div className="study-status"><span>{session.index + 1} / {session.order.length}</span><button className="text-button" type="button" aria-label="Keyboard shortcuts" onClick={() => setHelpOpen(true)}>Help <kbd>?</kbd></button></div>
      </div>
      <div className="study-display-controls" role="group" aria-label="Display options">
        <FontSizeControl value={fontSize} onChange={onFontSizeChange} />
        <button type="button" className="display-toggle" aria-label={`Traditional Chinese: ${showTraditional ? "on" : "off"}`} aria-pressed={showTraditional} title="Show Traditional Chinese (R)" onClick={toggleTraditional}>
          <span>Traditional</span><span className="display-toggle-track" aria-hidden="true"><span /></span>
        </button>
      </div>
        <Flashcard
          showTraditional={showTraditional}
          active={hotkeysEnabled}
          card={card}
          showPinyin={session.showPinyin}
          showTranslation={session.showTranslation}
          onTogglePinyin={() => act({ type: "toggle-pinyin" })}
          onToggleTranslation={() => act({ type: "toggle-translation" })}
          onRevealAll={() => act({ type: "reveal-all" })}
          navigation={
            <div className="study-navigation" role="group" aria-label="Navigate cards">
              <button type="button" className="secondary-button" onClick={() => act({ type: "previous" })}><kbd>A</kbd><span>Previous</span></button>
              <button type="button" className="primary-button" onClick={() => act({ type: "reveal-next" })}><kbd>Space</kbd><span>Reveal next</span></button>
              <button type="button" className="secondary-button" onClick={() => act({ type: "next" })}><span>Next</span><kbd>D</kbd></button>
            </div>
          }
        />
      {writeError ? <p className="error-banner" role="alert">{writeError}</p> : null}
      <div className="confidence-section">
        <p className="confidence-prompt">How well did you recall it?</p>
        <div className="confidence-controls" role="group" aria-label="Rate confidence">
          {confidenceLabels.map(([confidence, label]) => <button key={confidence} type="button" onClick={() => rate(confidence)}>{label}</button>)}
        </div>
      </div>
      <ShortcutHelpDialog open={helpOpen} onOpenChange={setHelpOpen} shuffled={session.shuffled} onToggleShuffle={toggleShuffle} />
    </section>
  )
}
