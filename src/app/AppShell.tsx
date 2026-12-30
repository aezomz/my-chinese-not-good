import * as AlertDialog from "@radix-ui/react-alert-dialog"
import { lazy, Suspense, useEffect, useMemo, useState } from "react"

import { ConsolidationView } from "../features/consolidation/ConsolidationView"
import { createDeckRepository } from "../features/decks/deckRepository"
import { DecksView } from "../features/decks/DecksView"
import { loadBundledDecks } from "../features/decks/loadBundledDecks"
import { createProgressRepository } from "../features/decks/progressRepository"
import type { Deck } from "../features/decks/types"
import { StudyView } from "../features/study/StudyView"
import type { FontSize } from "../shared/FontSizeControl"
import { removeStoredValue, type StorageError } from "../shared/storage"
import { loadPreferences, PREFERENCES_KEY, savePreferences } from "./preferences"

export type AppView = "study" | "consolidation" | "decks" | "reader"

const views: Array<{ id: AppView; label: string }> = [
  { id: "study", label: "Study" },
  { id: "reader", label: "Read text" },
  { id: "consolidation", label: "Consolidation" },
  { id: "decks", label: "Decks" },
]

interface Props {
  initialView?: AppView
  storage?: Storage
  loadDecks?: () => Promise<Deck[]>
}

const defaultLoadDecks = () => loadBundledDecks()
const ReaderView = lazy(() => import("../features/reader/ReaderView").then((module) => ({ default: module.ReaderView })))

function unavailableStorage(cause: unknown): Storage {
  const fail = (): never => { throw cause }
  return {
    get length() { return fail() },
    clear: fail,
    getItem: fail,
    key: fail,
    removeItem: fail,
    setItem: fail,
  }
}

export function AppShell({
  initialView = "study",
  storage: providedStorage,
  loadDecks = defaultLoadDecks,
}: Props) {
  const [activeView, setActiveView] = useState<AppView>(initialView)
  const [readerVisited, setReaderVisited] = useState(initialView === "reader")
  const resolvedStorage = useMemo(() => {
    if (providedStorage) return { storage: providedStorage, accessError: null }
    try {
      return { storage: window.localStorage, accessError: null }
    } catch (cause) {
      return {
        storage: unavailableStorage(cause),
        accessError: { kind: "unavailable", message: "Browser storage is unavailable.", cause } satisfies StorageError,
      }
    }
  }, [providedStorage])
  const { storage } = resolvedStorage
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
  const [fontSize, setFontSize] = useState<FontSize>(initialPreferences.ok ? initialPreferences.value.fontSize : "medium")
  const [showTraditional, setShowTraditional] = useState(initialPreferences.ok ? initialPreferences.value.showTraditional : true)
  const [bundledDecks, setBundledDecks] = useState<Deck[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const [storageError, setStorageError] = useState<StorageError | null>(
    resolvedStorage.accessError ?? (initialPreferences.ok
      ? deckRepository.lastError() ?? progressRepository.lastError()
      : initialPreferences.error),
  )
  const [resetRevision, setResetRevision] = useState(0)
  const [recoveryResetOpen, setRecoveryResetOpen] = useState(false)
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
    const result = savePreferences(storage, { selectedDeckId, shuffled, fontSize, showTraditional })
    if (!result.ok) setStorageError(result.error)
  }, [preferencesWritable, selectedDeckId, shuffled, fontSize, showTraditional, storage])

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
    setFontSize("medium")
    setShowTraditional(true)
    setPreferencesWritable(true)
    setStorageError(null)
    setResetRevision((value) => value + 1)
  }

  const renderViews = () => {
    if (activeView === "reader" && (loadError || !selectedDeck)) return null
    if (loadError) {
      return <section className="empty-state"><h1>{activeLabel}</h1><p role="alert">{loadError}</p></section>
    }
    if (!selectedDeck) {
      return <section className="empty-state"><h1>{activeLabel}</h1><p>Loading your decks…</p></section>
    }
    return (
      <>
        <div id="panel-study" role="tabpanel" aria-labelledby="tab-study" hidden={activeView !== "study"}>
        <StudyView
          key={`${selectedDeck.id}-${resetRevision}`}
          deck={selectedDeck}
          decks={allDecks}
          onSelectDeck={selectDeck}
          progressRepository={progressRepository}
          initialShuffled={shuffled}
          onShuffleChange={setShuffled}
          fontSize={fontSize}
          onFontSizeChange={setFontSize}
          initialShowTraditional={showTraditional}
          onTraditionalChange={setShowTraditional}
          hotkeysEnabled={activeView === "study"}
        />
        </div>
        <div id="panel-consolidation" role="tabpanel" aria-labelledby="tab-consolidation" hidden={activeView !== "consolidation"}>
        <ConsolidationView
          deck={selectedDeck}
          progress={progressRepository.get(selectedDeck.id)}
          showTraditional={showTraditional}
          decks={allDecks}
          onSelectDeck={selectDeck}
        />
        </div>
        <div id="panel-decks" role="tabpanel" aria-labelledby="tab-decks" hidden={activeView !== "decks"}>
          <DecksView
            key={resetRevision}
            bundledDecks={bundledDecks}
            deckRepository={deckRepository}
            progressRepository={progressRepository}
            onSelectDeck={(deckId) => selectDeck(deckId, true)}
          />
        </div>
      </>
    )
  }

  return (
    <div className="app-shell" data-font-size={fontSize}>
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
                onClick={() => {
                  if (view.id === "reader") setReaderVisited(true)
                  setActiveView(view.id)
                }}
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
          <button type="button" className="secondary-button" onClick={() => setRecoveryResetOpen(true)}>Reset local data</button>
        </div>
      ) : null}

      <main id="main-content" className="main-content">
        <div id="panel-reader" role="tabpanel" aria-labelledby="tab-reader" hidden={activeView !== "reader"}>
          {readerVisited ? <Suspense fallback={<p role="status">Loading reader…</p>}>
            <ReaderView active={activeView === "reader"} fontSize={fontSize} onFontSizeChange={setFontSize} />
          </Suspense> : null}
        </div>
        {renderViews()}
      </main>

      <AlertDialog.Root open={recoveryResetOpen} onOpenChange={setRecoveryResetOpen}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="dialog-overlay" />
          <AlertDialog.Content className="dialog-content">
            <AlertDialog.Title>Reset all local data?</AlertDialog.Title>
            <AlertDialog.Description>
              This permanently removes every imported deck, confidence score, and saved preference from this browser.
            </AlertDialog.Description>
            <div className="dialog-actions">
              <AlertDialog.Cancel className="secondary-button">Cancel</AlertDialog.Cancel>
              <AlertDialog.Action className="danger-button" onClick={resetLocalData}>Reset everything</AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  )
}
