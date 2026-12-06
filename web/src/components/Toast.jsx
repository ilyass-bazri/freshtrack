import { createContext, useCallback, useContext, useState } from 'react'
import Icon from './Icon'

const ToastContext = createContext(() => {})

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)

  // action: optional { label, onClick } button, e.g. "Annuler" or "Imprimer l’étiquette"; the toast then stays longer.
  const show = useCallback((message, tone = 'succes', action = null) => {
    const id = Date.now()
    setToast({ id, message, tone, action })
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), action ? 7000 : 3500)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:justify-end">
        {toast && (
          <p className={`pointer-events-auto flex items-center gap-2 rounded-md px-4 py-3 font-semibold text-white shadow-lg ${toast.tone === 'erreur' ? 'bg-expire' : 'bg-encre'}`}>
            <Icon name={toast.tone === 'erreur' ? 'alerte' : 'valider'} />
            {toast.message}
            {toast.action && (
              <button type="button" onClick={() => { setToast(null); toast.action.onClick() }}
                className="ml-2 min-h-11 rounded-md px-3 underline underline-offset-2 hover:bg-white/15">
                {toast.action.label}
              </button>
            )}
          </p>
        )}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
