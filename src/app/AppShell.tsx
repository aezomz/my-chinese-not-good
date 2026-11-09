import { useState } from "react"

export type AppView = "study" | "consolidation" | "decks"

const views: Array<{ id: AppView; label: string }> = [
  { id: "study", label: "Study" },
  { id: "consolidation", label: "Consolidation" },
  { id: "decks", label: "Decks" },
]

export function AppShell({ initialView = "study" }: { initialView?: AppView }) {
  const [activeView, setActiveView] = useState<AppView>(initialView)
  const activeLabel = views.find((view) => view.id === activeView)?.label ?? "Study"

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

      <main
        id="main-content"
        className="main-content"
        role="tabpanel"
        aria-labelledby={`tab-${activeView}`}
      >
        <section id={`panel-${activeView}`}>
          <p className="eyebrow">Browser-only Chinese practice</p>
          <h1>{activeLabel}</h1>
          <p className="placeholder-copy">This view is ready for its feature implementation.</p>
        </section>
      </main>
    </div>
  )
}
