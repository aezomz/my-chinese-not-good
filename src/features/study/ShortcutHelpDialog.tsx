import * as Dialog from "@radix-ui/react-dialog"

const shortcuts = [
  ["A / D", "Previous / next card"], ["W", "Toggle pinyin"], ["E", "Toggle English"],
  ["F", "Reveal all"], ["T", "Toggle shuffle"], ["Space", "Reveal next field"],
  ["R", "Toggle Traditional Chinese"],
  ["1", "Again — did not recall"], ["2", "Hard — recalled with difficulty"],
  ["3", "Good — recalled correctly"], ["4", "Easy — immediate recall"],
]

export function ShortcutHelpDialog({ open, onOpenChange, shuffled, onToggleShuffle }: { open: boolean; onOpenChange: (open: boolean) => void; shuffled: boolean; onToggleShuffle: () => void }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <Dialog.Title>Keyboard shortcuts</Dialog.Title>
          <Dialog.Description>Study with your left hand. Shortcuts pause while you type in a field.</Dialog.Description>
          <dl className="shortcut-list">
            {shortcuts.map(([key, description]) => <div key={key}><dt><kbd>{key}</kbd></dt><dd>{description}</dd></div>)}
          </dl>
          <div className="dialog-actions">
            <button type="button" className="secondary-button" aria-pressed={shuffled} onClick={onToggleShuffle}>Shuffle {shuffled ? "on" : "off"}</button>
            <Dialog.Close className="primary-button">Close</Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
