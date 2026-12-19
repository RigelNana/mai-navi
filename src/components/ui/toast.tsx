import { useEffect, useState } from 'react'
import { RotateCcw, X } from 'lucide-react'

export type ToastMessage = {
  id: number
  text: string
  undoLabel?: string
  onUndo?: () => void
}

export function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastMessage | null
  onDismiss: () => void
}) {
  const [rendered, setRendered] = useState<ToastMessage | null>(toast)
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    if (toast) {
      setRendered(toast)
      setClosing(false)
      const timer = window.setTimeout(() => {
        setClosing(true)
      }, toast.onUndo ? 4800 : 2200)
      return () => window.clearTimeout(timer)
    } else if (rendered) {
      setClosing(true)
    }
  }, [toast])

  useEffect(() => {
    if (!closing) return
    const timer = window.setTimeout(() => {
      setRendered(null)
      setClosing(false)
      if (toast) onDismiss()
    }, 155)
    return () => window.clearTimeout(timer)
  }, [closing, onDismiss, toast])

  if (!rendered) return null

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-3">
      <div
        key={rendered.id}
        role="status"
        aria-live="polite"
        data-state={closing ? 'closed' : 'open'}
        className="anim-toast pointer-events-auto flex max-w-full items-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--btn-primary-bg)] px-4 py-2.5 text-sm font-medium text-[var(--btn-primary-fg)] shadow-[var(--shadow-dialog)]"
      >
        <span className="truncate">{rendered.text}</span>
        {rendered.onUndo && (
          <button
            type="button"
            onClick={() => {
              rendered.onUndo?.()
              setClosing(true)
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold transition-colors hover:bg-white/25 dark:bg-black/15 dark:hover:bg-black/25"
          >
            <RotateCcw size={12} />
            {rendered.undoLabel ?? '撤销'}
          </button>
        )}
        <button
          type="button"
          aria-label="关闭提示"
          onClick={() => setClosing(true)}
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-md opacity-70 transition-opacity hover:opacity-100"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
}
