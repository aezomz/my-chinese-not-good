import type { Card } from "../decks/types"

interface Props {
  card: Card
  showPinyin: boolean
  showTranslation: boolean
  onTogglePinyin: () => void
  onToggleTranslation: () => void
  onRevealAll: () => void
}

export function Flashcard({ card, showPinyin, showTranslation, onTogglePinyin, onToggleTranslation, onRevealAll }: Props) {
  const distinctTraditional = card.traditional && card.traditional !== card.simplified

  return (
    <article className={`flashcard ${card.kind === "sentence" ? "sentence-card" : "word-card"}`} data-testid="flashcard">
      <p className="card-kind">{card.kind === "sentence" ? "Sentence" : "Vocabulary"}</p>
      <div className="characters" lang="zh-Hans">{card.simplified}</div>
      {distinctTraditional ? <div className="traditional" lang="zh-Hant">{card.traditional}</div> : null}
      <div className="answer-area" aria-live="polite">
        {showPinyin ? <p className="pinyin">{card.pinyin}</p> : null}
        {showTranslation ? <p className="translation">{card.translation}</p> : null}
      </div>
      <div className="card-reveal-controls">
        <button type="button" className="secondary-button" aria-pressed={showPinyin} onClick={onTogglePinyin}>W · Pinyin</button>
        <button type="button" className="secondary-button" aria-pressed={showTranslation} onClick={onToggleTranslation}>E · English</button>
        <button type="button" className="secondary-button" onClick={onRevealAll}>F · Reveal all</button>
      </div>
    </article>
  )
}
