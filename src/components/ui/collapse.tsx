import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Smooth height + GPU transform/opacity collapse that avoids mobile CSS Grid
 * `0fr -> 1fr` per-frame track re-layout jank, handles mid-flight reversals,
 * and lazily mounts children only while open or closing.
 */
export function SmoothCollapse({ open, children }: { open: boolean; children: ReactNode }) {
  const [mounted, setMounted] = useState(open)
  const [visible, setVisible] = useState(open)
  const outerRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) setMounted(true)
  }, [open])

  useLayoutEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) return

    let raf = 0

    if (open) {
      const isFreshMount = !outer.style.height
      const startHeight = isFreshMount ? 0 : outer.getBoundingClientRect().height
      const targetHeight = inner.scrollHeight
      outer.style.transition = 'none'
      outer.style.height = `${startHeight}px`
      void outer.offsetHeight
      raf = requestAnimationFrame(() => {
        outer.style.transition = 'height 260ms cubic-bezier(0.22, 1, 0.36, 1)'
        outer.style.height = `${targetHeight}px`
        setVisible(true)
      })
    } else if (mounted) {
      const currentHeight = outer.getBoundingClientRect().height || inner.scrollHeight
      outer.style.transition = 'none'
      outer.style.height = `${currentHeight}px`
      void outer.offsetHeight
      raf = requestAnimationFrame(() => {
        outer.style.transition = 'height 220ms cubic-bezier(0.32, 0.72, 0, 1)'
        outer.style.height = '0px'
        setVisible(false)
      })
    }

    return () => cancelAnimationFrame(raf)
  }, [open, mounted])

  const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== outerRef.current || e.propertyName !== 'height') return
    if (open) {
      if (outerRef.current) outerRef.current.style.height = 'auto'
    } else {
      setMounted(false)
    }
  }

  if (!mounted) return null

  return (
    <div
      ref={outerRef}
      onTransitionEnd={handleTransitionEnd}
      style={{ contain: 'layout style paint' }}
      className="overflow-hidden will-change-[height] motion-reduce:transition-none"
    >
      <div
        ref={innerRef}
        style={{
          transform: visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, -6px, 0)',
          opacity: visible ? 1 : 0,
        }}
        className="transition-[transform,opacity] duration-[230ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[transform,opacity] motion-reduce:transition-none"
      >
        {children}
      </div>
    </div>
  )
}
