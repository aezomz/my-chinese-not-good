import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { AppShell } from "./AppShell"

describe("AppShell", () => {
  it("switches among Study, Consolidation, and Decks without URL routing", async () => {
    const user = userEvent.setup()
    const initialPathname = window.location.pathname

    render(<AppShell />)

    expect(screen.getByRole("heading", { name: "Study" })).toBeVisible()
    await user.click(screen.getByRole("tab", { name: "Consolidation" }))
    expect(screen.getByRole("heading", { name: "Consolidation" })).toBeVisible()
    await user.click(screen.getByRole("tab", { name: "Decks" }))
    expect(screen.getByRole("heading", { name: "Decks" })).toBeVisible()
    expect(window.location.pathname).toBe(initialPathname)
  })
})
