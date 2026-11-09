export type CardKind = "word" | "sentence"
export type Confidence = 1 | 2 | 3 | 4

export interface SourceCard {
  id?: string
  kind?: CardKind
  simplified: string
  traditional?: string
  pinyin: string
  translation: string
}

export interface SourceDeck {
  schemaVersion: 1
  id?: string
  name: string
  nativeLanguage?: string
  cards: SourceCard[]
}

export interface Card {
  id: string
  kind: CardKind
  simplified: string
  traditional?: string
  pinyin: string
  translation: string
}

export interface Deck {
  schemaVersion: 1
  id: string
  name: string
  nativeLanguage: string
  cards: Card[]
}

export interface DeckBackup {
  schemaVersion: 1
  type: "deck-backup"
  deck: SourceDeck
  confidence: Record<string, Confidence>
}

export type ImportPayload =
  | { type: "deck"; deck: SourceDeck }
  | { type: "deck-backup"; deck: SourceDeck; confidence: Record<string, Confidence> }
