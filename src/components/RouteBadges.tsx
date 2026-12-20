import {
  Activity,
  ArrowDownAZ,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Calendar,
  Check,
  ChevronRight,
  History,
  LayoutGrid,
  ListMusic,
  Shuffle,
  Signal,
  SlidersHorizontal,
  Type,
} from 'lucide-react'
import { types, type Chart } from '@/model'
import { cn } from '@/lib/utils'
import { ChartBadge } from './ui/chart-badge'
import { SongItem } from './ui/song-item'

const FILTER_ICONS = [LayoutGrid, Type, BarChart3, History, ListMusic] as const
const SORT_ICONS = [ArrowDownAZ, Signal, Calendar, Activity] as const
const FILTER_SHORT = ['流派', '曲名', '等级', '版本', '全部'] as const
const SORT_SHORT = ['曲名序', '等级', '日期', 'BPM'] as const

export function ModeChip({
  f,
  s,
  tab,
  emphasize = false,
}: {
  f: number
  s: number
  tab?: string
  emphasize?: boolean
}) {
  const FIcon = FILTER_ICONS[f] ?? LayoutGrid
  const SIcon = SORT_ICONS[s] ?? ArrowDownAZ
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1 rounded-[5px] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] leading-none',
        emphasize
          ? 'font-semibold text-[var(--fg-primary)]'
          : 'font-medium text-[var(--fg-secondary)]',
      )}
    >
      <FIcon size={11} strokeWidth={1.9} className="shrink-0 opacity-75" />
      <span className="shrink-0">{FILTER_SHORT[f]}</span>
      <span className="opacity-35">·</span>
      <SIcon size={11} strokeWidth={1.9} className="shrink-0 opacity-75" />
      <span className="shrink-0">{SORT_SHORT[s]}</span>
      {tab && (
        <>
          <span className="opacity-35">·</span>
          <span className="truncate">{tab}</span>
        </>
      )}
    </span>
  )
}

export function FilterChip({ f, emphasize = false }: { f: number; emphasize?: boolean }) {
  const FIcon = FILTER_ICONS[f] ?? LayoutGrid
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[5px] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] leading-none',
        emphasize
          ? 'font-semibold text-[var(--fg-primary)]'
          : 'font-medium text-[var(--fg-secondary)]',
      )}
    >
      <FIcon size={11} strokeWidth={1.9} className="shrink-0 opacity-75" />
      <span>{FILTER_SHORT[f]}</span>
    </span>
  )
}

export function SortChip({ s, emphasize = false }: { s: number; emphasize?: boolean }) {
  const SIcon = SORT_ICONS[s] ?? ArrowDownAZ
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[5px] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] leading-none',
        emphasize
          ? 'font-semibold text-[var(--fg-primary)]'
          : 'font-medium text-[var(--fg-secondary)]',
      )}
    >
      <SIcon size={11} strokeWidth={1.9} className="shrink-0 opacity-75" />
      <span>{SORT_SHORT[s]}</span>
    </span>
  )
}

export function TabChip({ label, emphasize = false }: { label: string; emphasize?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[5px] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] leading-none',
        emphasize
          ? 'font-semibold text-[var(--fg-primary)]'
          : 'font-medium text-[var(--fg-secondary)]',
      )}
    >
      {label}
    </span>
  )
}

export function RandomChip({ tab }: { tab?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-[5px] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] leading-none font-medium text-[var(--accent-fg)]">
      <Shuffle size={10.5} strokeWidth={2} className="shrink-0" />
      {tab ? <span>{tab} · RANDOM</span> : <span>RANDOM</span>}
    </span>
  )
}

/**
 * Unified song + chart badge line used across RoutePanel steps & expanded trail rows.
 * Supports:
 * - Normal song landing: [Jacket] Title [DX/STD] [Diff Lv (· ds)]
 * - Difficulty transition: [Jacket] Title [DX/STD] [FromDiff] → [ToDiff]
 * - Chart-type transition: [Jacket] Title [FromType] → [ToType] [ToDiff]
 * - RANDOM landing: [RandomChip]
 */
export function SongLine({
  songId,
  chart,
  fromChart,
  transition,
  randomTab,
  full = false,
  jacketSize = 18,
  titleClassName,
}: {
  songId: number
  chart?: Chart | null
  fromChart?: Chart | null
  transition?: 'diff' | 'type'
  randomTab?: string
  full?: boolean
  jacketSize?: number
  titleClassName?: string
}) {
  if (songId < 0) {
    return <SongItem songId={songId} randomTab={randomTab} />
  }

  // Full mode on diff/type transitions: show complete SongItem on BOTH sides
  if (full && (transition === 'diff' || transition === 'type')) {
    return (
      <div className="flex w-full flex-col items-start gap-2">
        <SongItem
          songId={songId}
          chart={fromChart}
          full
          jacketSize={jacketSize}
          titleClassName={titleClassName}
        />
        <div className="relative flex min-w-0 max-w-full items-start">
          <ArrowRight
            size={11}
            className="pointer-events-none absolute top-[4px] -left-4 shrink-0 opacity-50"
          />
          <SongItem
            songId={songId}
            chart={chart}
            full
            jacketSize={jacketSize}
            titleClassName={titleClassName}
          />
        </div>
      </div>
    )
  }

  if (transition === 'diff') {
    return (
      <div className="flex min-w-0 flex-col items-start gap-1">
        <SongItem songId={songId} jacketSize={jacketSize} titleClassName={titleClassName} />
        <div className="flex flex-wrap items-center gap-1.5">
          {fromChart && <ChartBadge chart={fromChart} compact />}
          <ArrowRight size={11} className="shrink-0 opacity-50" />
          {chart && <ChartBadge chart={chart} compact hideType={Boolean(fromChart)} />}
        </div>
      </div>
    )
  }

  if (transition === 'type') {
    return (
      <div className="flex min-w-0 flex-col items-start gap-1">
        <SongItem songId={songId} jacketSize={jacketSize} titleClassName={titleClassName} />
        <div className="flex flex-wrap items-center gap-1.5">
          {fromChart && (
            <span
              className={cn(
                'inline-flex items-center rounded-[5px] px-1.5 py-0.5 text-[10.5px] leading-none font-bold',
                fromChart.b === 1
                  ? 'dx-rainbow'
                  : 'bg-[var(--type-std-bg)] text-[var(--type-std-fg)]',
              )}
            >
              {types[fromChart.b]}
            </span>
          )}
          <ArrowRight size={11} className="shrink-0 opacity-50" />
          {chart && <ChartBadge chart={chart} compact />}
        </div>
      </div>
    )
  }

  return (
    <SongItem
      songId={songId}
      chart={chart}
      full={full}
      jacketSize={jacketSize}
      titleClassName={titleClassName}
    />
  )
}

export function MenuKeyChip({ label, count }: { label: string; count: number }) {
  let content = <span>{label}</span>
  if (label === '打开菜单') {
    content = (
      <>
        <SlidersHorizontal size={10.5} strokeWidth={2} className="opacity-70" />
        <span>菜单</span>
      </>
    )
  } else if (label === '分类左') {
    content = (
      <>
        <ArrowLeft size={10.5} strokeWidth={2.2} />
        <span>分类</span>
      </>
    )
  } else if (label === '分类右') {
    content = (
      <>
        <span>分类</span>
        <ArrowRight size={10.5} strokeWidth={2.2} />
      </>
    )
  } else if (label === '切到排序栏') {
    content = (
      <>
        <ArrowRight size={10.5} strokeWidth={2.2} />
        <span>排序栏</span>
      </>
    )
  } else if (label === '排序左') {
    content = (
      <>
        <ArrowLeft size={10.5} strokeWidth={2.2} />
        <span>排序</span>
      </>
    )
  } else if (label === '排序右') {
    content = (
      <>
        <span>排序</span>
        <ArrowRight size={10.5} strokeWidth={2.2} />
      </>
    )
  } else if (label === '确认') {
    content = (
      <>
        <Check size={10.5} strokeWidth={2.4} />
        <span>确认</span>
      </>
    )
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] leading-none font-medium text-[var(--fg-secondary)]">
      {content}
      {count > 1 && <span className="tnum text-[var(--fg-muted)]">×{count}</span>}
    </span>
  )
}

export function MenuSequence({ keys }: { keys: string[] }) {
  const grouped: { key: string; count: number }[] = []
  for (const key of keys) {
    const prev = grouped[grouped.length - 1]
    if (prev && prev.key === key) prev.count++
    else grouped.push({ key, count: 1 })
  }
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-1 border-t border-[var(--border-subtle)]/45 pt-2">
      {grouped.map((item, idx) => (
        <span key={idx} className="inline-flex items-center gap-1">
          {idx > 0 && <ChevronRight size={11} className="text-[var(--fg-muted)] opacity-40" />}
          <MenuKeyChip label={item.key} count={item.count} />
        </span>
      ))}
    </div>
  )
}
