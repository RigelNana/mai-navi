import { diffs, types, type Chart } from '@/model'
import { useCatalog } from '@/lib/catalog'
import { cn } from '@/lib/utils'

const DIFF_STYLE = [
  'bg-[var(--diff-0-bg)] text-[var(--diff-0-fg)] ring-1 ring-inset ring-[var(--diff-0-border)]/60',
  'bg-[var(--diff-1-bg)] text-[var(--diff-1-fg)] ring-1 ring-inset ring-[var(--diff-1-border)]/60',
  'bg-[var(--diff-2-bg)] text-[var(--diff-2-fg)] ring-1 ring-inset ring-[var(--diff-2-border)]/60',
  'bg-[var(--diff-3-bg)] text-[var(--diff-3-fg)] ring-1 ring-inset ring-[var(--diff-3-border)]/60',
  // Re:MASTER: authentic maimai purple-on-white (白底紫字紫边)
  'bg-[var(--diff-4-bg)] text-[var(--diff-4-fg)] ring-1 ring-inset ring-[var(--diff-4-border)]',
] as const

const DIFF_SHORT = ['BAS', 'ADV', 'EXP', 'MAS', 'Re:M'] as const

export function ChartBadge({
  chart,
  compact = false,
  showRating = false,
  className,
}: {
  chart: Chart
  compact?: boolean
  showRating?: boolean
  className?: string
}) {
  const { T } = useCatalog()
  const lv = T[2][chart.l] ?? ''
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1 whitespace-nowrap', className)}>
      <span
        className={cn(
          'inline-flex shrink-0 items-center whitespace-nowrap rounded-[5px] px-1.5 py-0.5 text-[10.5px] font-bold leading-none tracking-[0.02em]',
          chart.b === 1
            ? 'bg-[var(--type-dx-bg)] text-[var(--type-dx-fg)]'
            : 'bg-[var(--type-std-bg)] text-[var(--type-std-fg)]',
        )}
      >
        {types[chart.b]}
      </span>
      <span
        className={cn(
          'tnum inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[5px] px-1.5 py-0.5 text-[10.5px] font-bold leading-none',
          DIFF_STYLE[chart.d] ?? DIFF_STYLE[3],
        )}
      >
        <span>{compact ? DIFF_SHORT[chart.d] : diffs[chart.d]}</span>
        <span>{lv}</span>
        {showRating && chart.ds != null && (
          <span className="opacity-75">· {(chart.ds / 10).toFixed(1)}</span>
        )}
      </span>
    </span>
  )
}
