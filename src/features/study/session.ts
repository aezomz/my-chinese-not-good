import type { Confidence, Deck } from "../decks/types"
import { createStudyOrder } from "./order"

export interface StudySession {
  sourceOrder: string[]
  order: string[]
  index: number
  shuffled: boolean
  showPinyin: boolean
  showTranslation: boolean
}

export type StudyAction =
  | { type: "previous" | "next" | "toggle-pinyin" | "toggle-translation" | "reveal-all" | "reveal-next" | "toggle-shuffle" }
  | { type: "rate"; confidence: Confidence }

export function createStudySession(
  deck: Deck,
  options: { shuffled: boolean; random?: () => number },
): StudySession {
  const sourceOrder = deck.cards.map((card) => card.id)
  return {
    sourceOrder,
    order: createStudyOrder(sourceOrder, options.shuffled, options.random),
    index: 0,
    shuffled: options.shuffled,
    showPinyin: false,
    showTranslation: false,
  }
}

function navigate(state: StudySession, offset: number): StudySession {
  if (state.order.length === 0) return state
  return {
    ...state,
    index: (state.index + offset + state.order.length) % state.order.length,
    showPinyin: false,
    showTranslation: false,
  }
}

export function reduceStudySession(state: StudySession, action: StudyAction): StudySession {
  switch (action.type) {
    case "previous": return navigate(state, -1)
    case "next":
    case "rate": return navigate(state, 1)
    case "toggle-pinyin": return { ...state, showPinyin: !state.showPinyin }
    case "toggle-translation": return { ...state, showTranslation: !state.showTranslation }
    case "reveal-all": return { ...state, showPinyin: true, showTranslation: true }
    case "reveal-next":
      if (!state.showPinyin) return { ...state, showPinyin: true }
      if (!state.showTranslation) return { ...state, showTranslation: true }
      return state
    case "toggle-shuffle": {
      const currentId = state.order[state.index]
      const shuffled = !state.shuffled
      const order = createStudyOrder(state.sourceOrder, shuffled)
      const currentIndex = currentId ? order.indexOf(currentId) : 0
      return { ...state, shuffled, order, index: Math.max(currentIndex, 0) }
    }
  }
}
