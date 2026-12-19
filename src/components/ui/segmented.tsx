import type { ReactNode } from 'react'
import { m } from 'motion/react'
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

const SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.82,
}

export function SegmentedControl<T extends string>({
  layoutId,
  value,
  options,
  onChange,
  ariaLabel,
  size = 'md',
  fullWidth = false,
  className,
}: {
  layoutId: string
  value: T
  options: SegmentedOption<T>[]
  onChange: (next: T) => void
  ariaLabel: string
  size?: '2xs' | 'xs' | 'sm' | 'md'
  fullWidth?: boolean
  className?: string
}) {
  const isCompact = size === '2xs' || size === 'xs'
  const innerRadius = isCompact ? 6 : 7

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center bg-[var(--bg-subtle)]',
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
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            disabled={opt.disabled}
            aria-pressed={active}
            onClick={() => !active && onChange(opt.value)}
            className={cn(
              'relative inline-flex h-full min-w-0 items-center justify-center font-medium select-none transition-colors duration-150 disabled:pointer-events-none disabled:opacity-35',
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
            {active && (
              <m.span
                layoutId={layoutId}
                transition={SPRING}
                style={{ borderRadius: innerRadius }}
                aria-hidden="true"
                className={cn(
                  'absolute inset-0',
                  isCompact ? 'rounded-[6px]' : 'rounded-[7px]',
                  opt.activeClassName ??
                    'bg-[var(--bg-surface)] shadow-xs dark:bg-[var(--bg-active)]',
                )}
              />
            )}
            <span className="relative z-10 inline-flex min-w-0 items-center justify-center gap-1">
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
