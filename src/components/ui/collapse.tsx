import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/**
 * 60fps mobile-friendly collapse:
 * - Lazily mounts children on first open, then keeps them mounted (display: none when closed)
 *   so re-expanding has zero DOM mount / image / memo churn.
 * - Drives outer height + inner GPU opacity/transform directly via DOM styles inside a single
 *   rAF with zero mid-animation React state updates.
 * - Uses `contain: layout style` on the inner container so child rows do not re-layout per frame.
 */
export function SmoothCollapse({ open, children }: { open: boolean; children: ReactNode }) {
  const [hasOpened, setHasOpened] = useState(open)
  const outerRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const initializedRef = useRef(false)

  useEffect(() => {
    if (open && !hasOpened) setHasOpened(true)
  }, [open, hasOpened])

  useLayoutEffect(() => {
    if (!hasOpened) return
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) return

    let raf = 0

    if (!initializedRef.current) {
      initializedRef.current = true
      if (open) {
        outer.style.display = 'block'
        outer.style.height = '0px'
        inner.style.opacity = '0'
        inner.style.transform = 'translate3d(0, -4px, 0)'
        const targetHeight = inner.offsetHeight
        void outer.offsetHeight
        raf = requestAnimationFrame(() => {
          outer.style.transition = 'height 210ms cubic-bezier(0.2, 0, 0, 1)'
          inner.style.transition =
            'transform 200ms cubic-bezier(0.2, 0, 0, 1), opacity 170ms ease-out'
          outer.style.height = `${targetHeight}px`
          inner.style.opacity = '1'
          inner.style.transform = 'translate3d(0, 0, 0)'
        })
      } else {
        outer.style.display = 'none'
        outer.style.height = '0px'
        inner.style.opacity = '0'
        inner.style.transform = 'translate3d(0, -4px, 0)'
      }
      return () => cancelAnimationFrame(raf)
    }

    if (open) {
      const wasHidden = outer.style.display === 'none'
      outer.style.display = 'block'
      const startHeight = wasHidden ? 0 : outer.getBoundingClientRect().height
      const targetHeight = inner.offsetHeight
      outer.style.transition = 'none'
      inner.style.transition = 'none'
      outer.style.height = `${startHeight}px`
      if (wasHidden) {
        inner.style.opacity = '0'
        inner.style.transform = 'translate3d(0, -4px, 0)'
      }
      void outer.offsetHeight
      raf = requestAnimationFrame(() => {
        outer.style.transition = 'height 210ms cubic-bezier(0.2, 0, 0, 1)'
        inner.style.transition =
          'transform 200ms cubic-bezier(0.2, 0, 0, 1), opacity 170ms ease-out'
        outer.style.height = `${targetHeight}px`
        inner.style.opacity = '1'
        inner.style.transform = 'translate3d(0, 0, 0)'
      })
    } else {
      const currentHeight = outer.getBoundingClientRect().height || inner.offsetHeight
      outer.style.transition = 'none'
      inner.style.transition = 'none'
      outer.style.height = `${currentHeight}px`
      void outer.offsetHeight
      raf = requestAnimationFrame(() => {
        outer.style.transition = 'height 180ms cubic-bezier(0.4, 0, 1, 1)'
        inner.style.transition = 'transform 150ms ease-in, opacity 130ms ease-in'
        outer.style.height = '0px'
        inner.style.opacity = '0'
        inner.style.transform = 'translate3d(0, -4px, 0)'
      })
    }

    return () => cancelAnimationFrame(raf)
  }, [open, hasOpened])

  const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== outerRef.current || e.propertyName !== 'height') return
    const outer = outerRef.current
    if (!outer) return
    if (open) {
      outer.style.height = 'auto'
    } else {
      outer.style.display = 'none'
    }
  }

  if (!hasOpened) return null

  return (
    <div
      ref={outerRef}
      onTransitionEnd={handleTransitionEnd}
      className="overflow-hidden motion-reduce:transition-none"
    >
      <div
        ref={innerRef}
        style={{ contain: 'layout style' }}
        className="will-change-[transform,opacity] motion-reduce:transition-none"
      >
        {children}
      </div>
    </div>
  )
}
