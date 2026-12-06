import { useEffect, useRef } from 'react'
import { IconButton } from './ui'

/** Modal side panel built on <dialog>: focus trap, Esc to close and backdrop come from the browser. */
export default function SidePanel({ open, title, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog.open) {
      dialog.showModal()
      dialog.querySelector('form input, form select, form textarea')?.focus() // start typing in the first field, not on ✕
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="panel-titre"
      className="panel m-0 ml-auto h-dvh max-h-dvh w-full max-w-md bg-plan p-0 text-encre shadow-2xl">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-trait px-6 py-3">
          <h2 id="panel-titre" className="text-[24px] font-bold">{title}</h2>
          <IconButton icon="fermer" label="Fermer" onClick={onClose} />
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{open && children}</div>
      </div>
    </dialog>
  )
}
