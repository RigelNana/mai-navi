import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type SegmentedOption<T extends string> = {
  value: T
  label: string
  shortLabel?: string
  icon?: ReactNode
  disabled?: boolean
  activeClassName?: string
  idleClassName?: string
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  size = 'md',
  fullWidth = false,
  className,
}: {
  layoutId?: string
  value: T
  options: SegmentedOption<T>[]
  onChange: (next: T) => void
  ariaLabel: string
  size?: '2xs' | 'xs' | 'sm' | 'md'
  fullWidth?: boolean
  className?: string
}) {
  const isCompact = size === '2xs' || size === 'xs'
  const pad = isCompact ? 2 : 3
  const activeIdx = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )
  const activeOpt = options[activeIdx]

  // For variable-width rails, measure ONLY the active button on change/resize
  const railRef = useRef<HTMLDivElement>(null)
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [rect, setRect] = useState<{ left: number; width: number } | null>(null)
  const [animate, setAnimate] = useState(false)

  useLayoutEffect(() => {
    if (fullWidth) {
      // Equal-width rails need zero DOM measurement; enable transition after first paint
      if (!animate) {
        const raf = requestAnimationFrame(() => setAnimate(true))
        return () => cancelAnimationFrame(raf)
      }
      return
    }
    const measure = () => {
      const btn = btnRefs.current[activeIdx]
      // Ignore measurements while ancestor is display:none so returning to view never replays a slide from x=0
      if (!btn || btn.offsetWidth === 0) return
      const left = btn.offsetLeft
      const width = btn.offsetWidth
      setRect((prev) => (prev && prev.left === left && prev.width === width ? prev : { left, width }))
    }
    measure()
    if (!animate) {
      const raf = requestAnimationFrame(() => setAnimate(true))
      const el = railRef.current
      if (!el || typeof ResizeObserver === 'undefined') return () => cancelAnimationFrame(raf)
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      return () => {
        cancelAnimationFrame(raf)
        ro.disconnect()
      }
    }
    const el = railRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [fullWidth, activeIdx, options.length, animate])

  const indicatorStyle = fullWidth
    ? {
        top: pad,
        bottom: pad,
        left: pad,
        width: `calc((100% - ${pad * 2}px) / ${options.length})`,
        transform: `translate3d(${activeIdx * 100}%, 0, 0)`,
      }
    : rect
      ? {
          top: pad,
          bottom: pad,
          left: 0,
          width: rect.width,
          transform: `translate3d(${rect.left}px, 0, 0)`,
        }
      : { opacity: 0 }

  return (
    <div
      ref={railRef}
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'relative inline-flex items-center bg-[var(--bg-subtle)]',
        isCompact ? 'rounded-lg p-[2px]' : 'rounded-[10px] p-[3px]',
        fullWidth && 'grid w-full',
        size === '2xs' && 'h-6',
        size === 'xs' && 'h-7',
        size === 'sm' && 'h-8.5',
        size === 'md' && 'h-9.5',
        className,
      )}
      style={
        fullWidth
          ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {/* Single GPU-composited sliding indicator — zero main-thread rAF */}
      <span
        aria-hidden="true"
        style={indicatorStyle}
        className={cn(
          'pointer-events-none absolute will-change-transform motion-reduce:transition-none',
          isCompact ? 'rounded-[6px]' : 'rounded-[7px]',
          animate &&
            (fullWidth
              ? 'transition-[transform,background-color] duration-[220ms] ease-[cubic-bezier(0.22,1.06,0.36,1)]'
              : 'transition-[transform,width,background-color] duration-[220ms] ease-[cubic-bezier(0.22,1.06,0.36,1)]'),
          activeOpt?.activeClassName ??
            'bg-[var(--bg-surface)] shadow-xs dark:bg-[var(--bg-active)]',
        )}
      />

      {options.map((opt, idx) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            ref={(el) => {
              btnRefs.current[idx] = el
            }}
            type="button"
            disabled={opt.disabled}
            aria-pressed={active}
            onClick={() => !active && onChange(opt.value)}
            className={cn(
              'relative z-10 inline-flex h-full min-w-0 items-center justify-center font-medium select-none transition-colors duration-150 disabled:pointer-events-none disabled:opacity-35',
              isCompact ? 'rounded-[6px]' : 'rounded-[7px]',
              size === '2xs' && 'px-2 text-[10.5px] font-medium',
              size === 'xs' && 'px-2.5 text-[11px] font-semibold',
              size === 'sm' && (fullWidth ? 'px-1.5 text-xs' : 'px-2.5 text-xs'),
              size === 'md' && 'px-3 text-[12.5px]',
              active
                ? opt.activeClassName
                  ? 'font-semibold text-white'
                  : 'font-semibold text-[var(--fg-primary)]'
                : cn(
                    'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]',
                    opt.idleClassName,
                  ),
            )}
          >
            <span className="inline-flex min-w-0 items-center justify-center gap-1">
              {opt.icon && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'inline-flex shrink-0 transition-opacity duration-150',
                    active ? 'opacity-95' : 'opacity-65',
                  )}
                >
                  {opt.icon}
                </span>
              )}
              <span className="truncate">
                {opt.shortLabel ? (
                  <>
                    <span className="sm:hidden">{opt.shortLabel}</span>
                    <span className="hidden sm:inline">{opt.label}</span>
                  </>
                ) : (
                  opt.label
                )}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
