import { createContext, useCallback, useContext, useState } from 'react'
import Icon from './Icon'

const ToastContext = createContext(() => {})

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)

  const show = useCallback((message, tone = 'succes') => {
    const id = Date.now()
    setToast({ id, message, tone })
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 3500)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:justify-end">
        {toast && (
          <p className={`pointer-events-auto flex items-center gap-2 rounded-md px-4 py-3 font-semibold text-white shadow-lg ${toast.tone === 'erreur' ? 'bg-expire' : 'bg-encre'}`}>
            <Icon name={toast.tone === 'erreur' ? 'alerte' : 'valider'} />
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
