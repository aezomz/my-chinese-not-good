import { Search } from "lucide-react"
import { useMemo, useState } from "react"

import type { DeckProgress } from "../decks/progressRepository"
import type { Confidence, Deck } from "../decks/types"
import { filterCards, type ConfidenceFilter } from "./search"

interface Props {
  deck: Deck
  progress: DeckProgress
  decks: Deck[]
  onSelectDeck: (deckId: string) => void
  showTraditional?: boolean
}

export function ConsolidationView({ deck, progress, decks, onSelectDeck, showTraditional = true }: Props) {
  const [query, setQuery] = useState("")
  const [confidence, setConfidence] = useState<ConfidenceFilter>("all")
  const cards = useMemo(
    () => filterCards(deck.cards, query, confidence, progress),
    [confidence, deck.cards, progress, query],
  )

  return (
    <section className="feature-view" aria-labelledby="consolidation-heading">
      <div className="view-heading">
        <div>
          <p className="eyebrow">{deck.name}</p>
          <h1 id="consolidation-heading">Consolidation</h1>
          <p className="view-subtitle">{deck.cards.length} {deck.cards.length === 1 ? "card" : "cards"}</p>
        </div>
        <label className="inline-field">Deck
          <select value={deck.id} onChange={(event) => onSelectDeck(event.target.value)}>
            {decks.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
      </div>

      <div className="table-toolbar">
        <label className="search-field">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search vocabulary</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search characters, pinyin, or English" />
        </label>
        <label className="inline-field">Confidence
          <select
            aria-label="Confidence"
            value={confidence}
            onChange={(event) => {
              const value = event.target.value
              setConfidence(value === "all" || value === "unrated" ? value : Number(value) as Confidence)
            }}
          >
            <option value="all">All confidence</option>
            <option value="unrated">Not rated</option>
            <option value="1">1 — Again</option>
            <option value="2">2 — Hard</option>
            <option value="3">3 — Good</option>
            <option value="4">4 — Easy</option>
          </select>
        </label>
      </div>

      <div className="table-scroll">
        <table className="vocabulary-table">
          <thead><tr><th>Characters</th><th>Pinyin</th><th>English</th><th>Confidence</th></tr></thead>
          <tbody>
            {cards.map((card) => {
              const rating = Object.hasOwn(progress, card.id) ? progress[card.id] : undefined
              const traditional = showTraditional && card.traditional && card.traditional !== card.simplified ? ` · ${card.traditional}` : ""
              return (
                <tr key={card.id}>
                  <td className="table-characters">{card.simplified}{traditional}</td>
                  <td>{card.pinyin}</td>
                  <td>{card.translation}</td>
                  <td>{rating ? `${rating} / 4` : "Not rated"}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {cards.length === 0 ? <p className="empty-table">No cards match these filters.</p> : null}
      </div>
      <p className="storage-note">Decks and confidence scores are stored only in this browser.</p>
    </section>
  )
}
