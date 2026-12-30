import type { ReactNode } from "react"
import type { Card } from "../decks/types"
import { SpeakButton } from "../../shared/SpeakButton"

interface Props {
  card: Card
  showPinyin: boolean
  showTranslation: boolean
  onTogglePinyin: () => void
  onToggleTranslation: () => void
  onRevealAll: () => void
  navigation?: ReactNode
  active?: boolean
  showTraditional?: boolean
}

export function Flashcard({ card, showPinyin, showTranslation, onTogglePinyin, onToggleTranslation, onRevealAll, navigation, active = true, showTraditional = true }: Props) {
  const distinctTraditional = showTraditional && card.traditional && card.traditional !== card.simplified

  return (
    <article className={`flashcard ${card.kind === "sentence" ? "sentence-card" : "word-card"}`} data-testid="flashcard">
      <p className="card-kind">{card.kind === "sentence" ? "Sentence" : "Vocabulary"}</p>
      <div className="characters" lang="zh-Hans">{card.simplified}</div>
      {showPinyin ? <p className="pinyin phrase-pinyin">{card.pinyin}</p> : null}
      {distinctTraditional ? <div className="traditional" lang="zh-Hant">{card.traditional}</div> : null}
      {distinctTraditional && showPinyin ? <p className="pinyin phrase-pinyin traditional-pinyin">{card.pinyin}</p> : null}
      <div className="answer-area" aria-live="polite">
        {showTranslation ? <p className="translation">{card.translation}</p> : null}
      </div>
      {navigation}
      <div className="card-reveal-controls" role="group" aria-label="Reveal answers">
        <SpeakButton text={card.simplified} active={active} />
        <button type="button" className="secondary-button" aria-pressed={showPinyin} onClick={onTogglePinyin}>Pinyin</button>
        <button type="button" className="secondary-button" aria-pressed={showTranslation} onClick={onToggleTranslation}>English</button>
        <button type="button" className="secondary-button" onClick={onRevealAll}>Reveal all</button>
      </div>
    </article>
  )
}
