import { useEffect, useRef } from 'react'
import { Button } from './ui'

export default function ConfirmDialog({ open, title, children, confirmLabel, loading, onConfirm, onCancel }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} onClose={onCancel} aria-labelledby="confirm-titre"
      className="confirm m-auto w-[calc(100%-2rem)] max-w-sm rounded-[10px] bg-plan p-6 text-encre shadow-2xl">
      <h2 id="confirm-titre" className="text-[24px] font-bold">{title}</h2>
      <div className="mt-2 text-acier">{children}</div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondaire" onClick={onCancel}>Annuler</Button>
        <Button variant="danger" loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </dialog>
  )
}
