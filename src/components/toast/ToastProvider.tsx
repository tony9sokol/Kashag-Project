import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ToastContext, type ToastTone } from './toastContext'

const TOAST_DURATION_MILLISECONDS = 3500

interface ToastMessage {
  id: number
  message: string
  tone: ToastTone
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const showToast = useCallback((message: string, tone: ToastTone = 'success') => {
    setToast({ id: Date.now(), message, tone })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timeoutId = window.setTimeout(() => setToast(null), TOAST_DURATION_MILLISECONDS)
    return () => window.clearTimeout(timeoutId)
  }, [toast])

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="toast-area" aria-live="polite">
        {toast && (
          <div key={toast.id} className={`toast ${toast.tone}`} role={toast.tone === 'error' ? 'alert' : 'status'}>
            {toast.message}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}
