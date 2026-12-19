import type { ReactNode } from 'react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = 'max-w-[480px]',
  bodyClassName,
  autoFocusInput = false,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  maxWidth?: string
  bodyClassName?: string
  autoFocusInput?: boolean
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="anim-overlay fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop)] p-3 backdrop-blur-[2px] sm:p-4">
          <DialogPrimitive.Content
            aria-describedby={undefined}
            onOpenAutoFocus={(event) => {
              if (!autoFocusInput) return
              const input = (event.target as HTMLElement).querySelector('input')
              if (input) {
                event.preventDefault()
                input.focus({ preventScroll: true })
              }
            }}
            className={cn(
              'anim-modal relative flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-dialog)] outline-none',
              maxWidth,
            )}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
              <div className="min-w-0">
                <DialogPrimitive.Title className="truncate text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--fg-primary)]">
                  {title}
                </DialogPrimitive.Title>
                {subtitle && (
                  <p className="mt-0.5 truncate text-xs text-[var(--fg-muted)]">{subtitle}</p>
                )}
              </div>
              <DialogPrimitive.Close
                aria-label="关闭"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--fg-primary)] active:scale-95"
              >
                <X size={17} />
              </DialogPrimitive.Close>
            </div>
            <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain', bodyClassName)}>
              {children}
            </div>
            {footer && (
              <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 px-5 py-3">
                {footer}
              </div>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Overlay>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
