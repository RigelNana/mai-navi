import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Minus,
  Plus,
  Repeat2,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react'
import type { Point } from '@/model'
import { OP_LABELS, useCatalog, type RouteStepGroup } from '@/lib/catalog'
import { cn } from '@/lib/utils'
import { ModalDialog } from './ui/dialog'
import { Button } from './ui/button'
import { Jacket } from './ui/jacket'
import { ChartBadge } from './ui/chart-badge'
import { SegmentedControl } from './ui/segmented'

const OP_ICONS = [
  ArrowLeft,
  ArrowRight,
  ChevronsLeft,
  ChevronsRight,
  Minus,
  Plus,
  Repeat2,
  SlidersHorizontal,
]

type GuideMode = 'grouped' | 'key'

type GuideItem = {
  action: number
  headline: string
  detail?: string
  keys?: string[]
  point: Point
  inMenu: boolean
}

export function WalkthroughModal({
  open,
  groups,
  onClose,
  onArrive,
}: {
  open: boolean
  groups: RouteStepGroup[]
  onClose: () => void
  onArrive: (point: Point) => void
}) {
  const { chart, title, songIdOf, tabName, modeLabel } = useCatalog()
  const [mode, setMode] = useState<GuideMode>('grouped')
  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState<'next' | 'prev'>('next')

  const items: GuideItem[] = useMemo(() => {
    const buildDetail = (action: number, from: Point, to: Point): string | undefined => {
      if (action === 7) return `${modeLabel(from)} → ${modeLabel(to)}`
      if (action === 2 || action === 3) {
        return `「${tabName(from)}」→「${tabName(to)}」${to.e < 0 ? '组尾 RANDOM' : '首曲'}`
      }
      if ((action === 0 || action === 1) && tabName(from) !== tabName(to)) {
        return `跨至「${tabName(to)}」${to.e < 0 ? '组尾 RANDOM' : ''}`
      }
      return undefined
    }

    if (mode === 'grouped') {
      return groups.map((g) => ({
        action: g.action,
        headline:
          g.action === 7
            ? OP_LABELS[7]
            : g.cost > 1
              ? `${OP_LABELS[g.action]} × ${g.cost}`
              : OP_LABELS[g.action],
        detail: buildDetail(g.action, g.from, g.to),
        keys: g.action === 7 ? g.keys : undefined,
        point: g.to,
        inMenu: false,
      }))
    }
    return groups.flatMap((g) =>
      g.keys.map((key, idx) => {
        const pt = g.action === 7 ? (idx === g.keys.length - 1 ? g.to : g.from) : g.trail[idx]
        const prevPt = idx === 0 ? g.from : g.action === 7 ? g.from : g.trail[idx - 1]
        return {
          action: g.action,
          headline: key,
          detail: g.action === 7 ? `${modeLabel(g.from)} → ${modeLabel(g.to)}` : buildDetail(g.action, prevPt, pt),
          point: pt,
          inMenu: g.action === 7 && idx < g.keys.length - 1,
        }
      }),
    )
  }, [groups, mode, modeLabel, tabName])

  const safeIdx = Math.min(index, Math.max(0, items.length - 1))
  const current = items[safeIdx]
  const isLast = safeIdx === items.length - 1

  useEffect(() => {
    if (open) {
      setIndex(0)
      setDir('next')
    }
  }, [open, mode])

  const stepNext = () => {
    if (!current) return
    if (isLast) {
      onArrive(current.point)
    } else {
      setDir('next')
      setIndex((n) => Math.min(items.length - 1, n + 1))
    }
  }

  const stepPrev = () => {
    setDir('prev')
    setIndex((n) => Math.max(0, n - 1))
  }

  const restart = () => {
    setDir('prev')
    setIndex(0)
  }

  useEffect(() => {
    if (!open || !current) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        stepNext()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        stepPrev()
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault()
        restart()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, current, isLast, items.length, onArrive])

  const Icon = current ? (OP_ICONS[current.action] ?? SlidersHorizontal) : SlidersHorizontal
  const songId = current ? songIdOf(current.point) : -1
  const songChart = current ? chart(current.point) : undefined
  const pct = items.length ? ((safeIdx + 1) / items.length) * 100 : 0

  return (
    <ModalDialog
      open={open && Boolean(current)}
      onClose={onClose}
      title="机台操作引导"
      maxWidth="max-w-[440px]"
      bodyClassName="px-5 py-4"
      footer={
        <div className="flex items-center gap-2.5">
          <Button variant="secondary" size="lg" disabled={safeIdx === 0} onClick={stepPrev}>
            <ArrowLeft size={16} />
            上一步
          </Button>
          <Button variant="primary" size="lg" className="flex-1" onClick={stepNext}>
            <span>{isLast ? '已到达，更新起点' : '下一步'}</span>
            {isLast ? <Check size={16} /> : <ArrowRight size={16} />}
          </Button>
        </div>
      }
    >
      {current && (
        <>
          <div className="flex items-center justify-between gap-2">
            <SegmentedControl
              layoutId="walkthrough-mode-pill"
              ariaLabel="引导粒度"
              size="xs"
              value={mode}
              options={[
                { value: 'grouped', label: '按步操作' },
                { value: 'key', label: '逐键确认' },
              ]}
              onChange={setMode}
            />

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={restart}
                disabled={safeIdx === 0}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:text-[var(--fg-primary)] disabled:opacity-40"
              >
                <RotateCcw size={13} />
                重来
              </button>
              <span className="tnum text-xs font-semibold text-[var(--fg-secondary)]">
                {safeIdx + 1} / {items.length}
              </span>
            </div>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
            <div
              className="h-full rounded-full bg-[var(--btn-primary-bg)] transition-[width] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div
            key={`${mode}-${safeIdx}`}
            className={cn(
              'py-6 text-center',
              dir === 'next' ? 'anim-walk-next' : 'anim-walk-prev',
            )}
          >
            <div className="mx-auto flex size-13 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--fg-primary)]">
              <Icon size={22} strokeWidth={1.75} />
            </div>
            <h3 className="tnum mt-4 text-2xl font-bold tracking-[-0.02em] text-[var(--fg-primary)]">
              {current.headline}
            </h3>

            {current.detail && (
              <p className="mt-1.5 text-xs font-medium text-[var(--fg-secondary)]">
                {current.detail}
              </p>
            )}

            {current.keys && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-xs text-[var(--fg-secondary)]">
                {current.keys
                  .reduce<{ key: string; count: number }[]>((acc, k) => {
                    const prev = acc[acc.length - 1]
                    if (prev && prev.key === k) prev.count++
                    else acc.push({ key: k, count: 1 })
                    return acc
                  }, [])
                  .map((item, i) => (
                    <span key={i} className="inline-flex items-center gap-1.5">
                      {i > 0 && <ChevronRight size={12} className="text-[var(--fg-muted)] opacity-60" />}
                      <span className="font-medium">
                        {item.key}
                        {item.count > 1 && <span className="tnum ml-0.5 text-[var(--fg-muted)]">×{item.count}</span>}
                      </span>
                    </span>
                  ))}
              </div>
            )}

            <p className="mt-5 text-xs font-medium text-[var(--fg-muted)]">
              {current.inMenu ? '在筛选/排序菜单中操作' : '操作后画面应停在'}
            </p>

            <div className="mt-2.5 flex items-center gap-3 rounded-xl bg-[var(--bg-subtle)]/65 p-3 text-left">
              <Jacket songId={songId} size={50} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14.5px] font-semibold text-[var(--fg-primary)]">
                  {title(songId)}
                </div>
                <div className="mt-0.5 truncate text-xs text-[var(--fg-muted)]">
                  {modeLabel(current.point)} · {tabName(current.point)}
                </div>
                {songChart && (
                  <div className="mt-1.5">
                    <ChartBadge chart={songChart} compact showRating />
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </ModalDialog>
  )
}
