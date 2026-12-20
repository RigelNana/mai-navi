import { Shuffle } from 'lucide-react'
import type { Chart } from '@/model'
import { useCatalog } from '@/lib/catalog'
import { cn } from '@/lib/utils'
import { Jacket } from './jacket'
import { ChartBadge } from './chart-badge'

/**
 * Reusable song display unit: `[Jacket] Title [ChartBadge]` (or `RANDOM` chip when songId < 0).
 * Used consistently across route steps, expanded trails, and full-detail transitions.
 */
export function SongItem({
  songId,
  chart,
  randomTab,
  full = false,
  hideType = false,
  jacketSize = 18,
  titleClassName,
  className,
}: {
  songId: number
  chart?: Chart | null
  randomTab?: string
  full?: boolean
  hideType?: boolean
  jacketSize?: number
  titleClassName?: string
  className?: string
}) {
  const { title } = useCatalog()

  if (songId < 0) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-[5px] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] leading-none font-medium text-[var(--accent-fg)]',
          className,
        )}
      >
        <Shuffle size={10.5} strokeWidth={2} className="shrink-0" />
        {randomTab ? <span>{randomTab} · RANDOM</span> : <span>RANDOM</span>}
      </span>
    )
  }

  return (
    <span className={cn('inline-flex min-w-0 flex-wrap items-center gap-1.5', className)}>
      <span className="inline-flex min-w-0 items-center gap-1.5">
        <Jacket
          songId={songId}
          size={jacketSize}
          className={jacketSize >= 22 ? 'rounded-md' : 'rounded-[4px]'}
        />
        <span
          className={cn(
            'min-w-0 truncate font-medium text-[var(--fg-secondary)]',
            titleClassName,
          )}
        >
          {title(songId)}
        </span>
      </span>
      {chart && (
        <ChartBadge chart={chart} compact={!full} showRating={full} hideType={hideType} />
      )}
    </span>
  )
}
