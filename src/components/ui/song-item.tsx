import { Shuffle } from 'lucide-react'
import type { Chart } from '@/model'
import { useCatalog } from '@/lib/catalog'
import { cn } from '@/lib/utils'
import { Jacket } from './jacket'
import { ChartBadge } from './chart-badge'

/**
 * Reusable song display unit:
 * - Line 1: `[Jacket] Title`
 * - Line 2: `[DX/STD] [Difficulty Lv (· ds)]`
 * (or a single `RANDOM` chip when songId < 0).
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

  if (full) {
    return (
      <div className={cn('flex min-w-0 flex-col items-start gap-1', className)}>
        <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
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
        {chart && <ChartBadge chart={chart} showRating hideType={hideType} />}
      </div>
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
      {chart && <ChartBadge chart={chart} compact hideType={hideType} />}
    </span>
  )
}
