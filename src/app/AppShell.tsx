import { useEffect, useMemo, useState } from "react"

import { ConsolidationView } from "../features/consolidation/ConsolidationView"
import { createDeckRepository } from "../features/decks/deckRepository"
import { DecksView } from "../features/decks/DecksView"
import { loadBundledDecks } from "../features/decks/loadBundledDecks"
import { createProgressRepository } from "../features/decks/progressRepository"
import type { Deck } from "../features/decks/types"
import { StudyView } from "../features/study/StudyView"
import { removeStoredValue, type StorageError } from "../shared/storage"
import { loadPreferences, PREFERENCES_KEY, savePreferences } from "./preferences"

export type AppView = "study" | "consolidation" | "decks"

const views: Array<{ id: AppView; label: string }> = [
  { id: "study", label: "Study" },
  { id: "consolidation", label: "Consolidation" },
  { id: "decks", label: "Decks" },
]

interface Props {
  initialView?: AppView
  storage?: Storage
  loadDecks?: () => Promise<Deck[]>
}

const defaultLoadDecks = () => loadBundledDecks()

export function AppShell({
  initialView = "study",
  storage = window.localStorage,
  loadDecks = defaultLoadDecks,
}: Props) {
  const [activeView, setActiveView] = useState<AppView>(initialView)
  const deckRepository = useMemo(() => createDeckRepository(storage), [storage])
  const progressRepository = useMemo(() => createProgressRepository(storage), [storage])
  const initialPreferences = useMemo(() => loadPreferences(storage), [storage])
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(
    initialPreferences.ok ? initialPreferences.value.selectedDeckId : null,
  )
  const [shuffled, setShuffled] = useState(
    initialPreferences.ok ? initialPreferences.value.shuffled : false,
  )
  const [preferencesWritable, setPreferencesWritable] = useState(initialPreferences.ok)
  const [bundledDecks, setBundledDecks] = useState<Deck[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const [storageError, setStorageError] = useState<StorageError | null>(
    initialPreferences.ok
      ? deckRepository.lastError() ?? progressRepository.lastError()
      : initialPreferences.error,
  )
  const [resetRevision, setResetRevision] = useState(0)
  const activeLabel = views.find((view) => view.id === activeView)?.label ?? "Study"
  const allDecks = [...bundledDecks, ...deckRepository.list()]
  const selectedDeck = allDecks.find((deck) => deck.id === selectedDeckId) ?? allDecks[0]

  useEffect(() => {
    let active = true
    loadDecks()
      .then((decks) => {
        if (!active) return
        setBundledDecks(decks)
        setLoadError(null)
        setSelectedDeckId((current) => decks.some((deck) => deck.id === current) || deckRepository.list().some((deck) => deck.id === current)
          ? current
          : decks[0]?.id ?? deckRepository.list()[0]?.id ?? null)
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : "Unable to load starter decks.")
      })
    return () => { active = false }
  }, [deckRepository, loadDecks])

  useEffect(() => {
    if (!preferencesWritable) return
    const result = savePreferences(storage, { selectedDeckId, shuffled })
    if (!result.ok) setStorageError(result.error)
  }, [preferencesWritable, selectedDeckId, shuffled, storage])

  const selectDeck = (deckId: string, startStudying = false) => {
    setSelectedDeckId(deckId)
    if (startStudying) setActiveView("study")
  }

  const resetLocalData = () => {
    const deckResult = deckRepository.reset()
    const progressResult = progressRepository.reset()
    const preferencesResult = removeStoredValue(storage, PREFERENCES_KEY)
    const failed = [deckResult, progressResult, preferencesResult].find((result) => !result.ok)
    if (failed && !failed.ok) {
      setStorageError(failed.error)
      return
    }
    setSelectedDeckId(bundledDecks[0]?.id ?? null)
    setShuffled(false)
    setPreferencesWritable(true)
    setStorageError(null)
    setResetRevision((value) => value + 1)
  }

  const renderView = () => {
    if (loadError) {
      return <section className="empty-state"><h1>{activeLabel}</h1><p role="alert">{loadError}</p></section>
    }
    if (!selectedDeck) {
      return <section className="empty-state"><h1>{activeLabel}</h1><p>Loading your decks…</p></section>
    }
    if (activeView === "study") {
      return (
        <StudyView
          key={`${selectedDeck.id}-${resetRevision}`}
          deck={selectedDeck}
          progressRepository={progressRepository}
          initialShuffled={shuffled}
          onShuffleChange={setShuffled}
        />
      )
    }
    if (activeView === "consolidation") {
      return (
        <ConsolidationView
          deck={selectedDeck}
          progress={progressRepository.get(selectedDeck.id)}
          decks={allDecks}
          onSelectDeck={selectDeck}
        />
      )
    }
    return (
      <DecksView
        key={resetRevision}
        bundledDecks={bundledDecks}
        deckRepository={deckRepository}
        progressRepository={progressRepository}
        onSelectDeck={(deckId) => selectDeck(deckId, true)}
      />
    )
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="#main-content" aria-label="My Chinese Is Not Good home">
          My Chinese Is Not Good
        </a>
        <nav aria-label="Primary">
          <div className="view-tabs" role="tablist" aria-label="Study views">
            {views.map((view) => (
              <button
                key={view.id}
                type="button"
                role="tab"
                aria-selected={activeView === view.id}
                aria-controls={`panel-${view.id}`}
                id={`tab-${view.id}`}
                className="view-tab"
                onClick={() => setActiveView(view.id)}
              >
                {view.label}
              </button>
            ))}
          </div>
        </nav>
      </header>

      {storageError ? (
        <div className="storage-recovery" role="alert">
          <span>{storageError.message} Reset local data to recover.</span>
          <button type="button" className="secondary-button" onClick={resetLocalData}>Reset local data</button>
        </div>
      ) : null}

      <main
        id="main-content"
        className="main-content"
        role="tabpanel"
        aria-labelledby={`tab-${activeView}`}
      >
        <div id={`panel-${activeView}`}>{renderView()}</div>
      </main>
    </div>
  )
}
