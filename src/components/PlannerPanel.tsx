import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  ArrowDownAZ,
  ArrowDownUp,
  BarChart3,
  Calendar,
  Flag,
  History,
  LayoutGrid,
  ListMusic,
  LocateFixed,
  Search,
  Signal,
  Type,
} from 'lucide-react'
import { diffs, oneOrder, types, type Chart, type Goal, type Point } from '@/model'
import { useCatalog } from '@/lib/catalog'
import { cn } from '@/lib/utils'
import { SelectField, type SelectOption } from './ui/select'
import { SegmentedControl, type SegmentedOption } from './ui/segmented'
import { Jacket } from './ui/jacket'
import { ChartBadge } from './ui/chart-badge'

const FILTER_SHORT = ['流派', '曲名', '等级', '版本', '全部'] as const
const SORT_SHORT = ['曲名序', '等级', '日期', 'BPM'] as const
const DIFF_LABELS = ['BAS', 'ADV', 'EXP', 'MAS', 'Re:M'] as const
const FILTER_ICONS = [LayoutGrid, Type, BarChart3, History, ListMusic] as const
const SORT_ICONS = [ArrowDownAZ, Signal, Calendar, Activity] as const

const DIFF_PILL_BG = [
  'bg-[var(--diff-0-solid)] shadow-2xs',
  'bg-[var(--diff-1-solid)] shadow-2xs',
  'bg-[var(--diff-2-solid)] shadow-2xs',
  'bg-[var(--diff-3-solid)] shadow-2xs',
  // Re:MASTER: unmistakable maimai purple-on-white (紫白)
  'bg-[var(--diff-4-solid)] ring-[1.5px] ring-inset ring-[var(--diff-4-border)] shadow-[0_1px_6px_rgb(168_85_247/0.2)]',
] as const

const FILTER_OPTIONS: SegmentedOption<string>[] = FILTER_SHORT.map((label, idx) => {
  const Icon = FILTER_ICONS[idx]
  return { value: String(idx), label, icon: <Icon size={12} strokeWidth={1.9} /> }
})

const SORT_OPTIONS: SegmentedOption<string>[] = SORT_SHORT.map((label, idx) => {
  const Icon = SORT_ICONS[idx]
  return { value: String(idx), label, icon: <Icon size={12} strokeWidth={1.9} /> }
})

const START_TYPE_OPTIONS: SegmentedOption<string>[] = [
  {
    value: '0',
    label: types[0],
    activeClassName: 'bg-[var(--type-std-solid)]',
    idleClassName: 'hover:text-[var(--type-std-fg)]',
  },
  {
    value: '1',
    label: types[1],
    activeClassName: 'dx-rainbow',
    idleClassName: 'hover:text-[var(--type-dx-fg)]',
  },
]

const VERSION_DIR_OPTIONS: SegmentedOption<'old' | 'new'>[] = [
  { value: 'old', label: '旧→新' },
  { value: 'new', label: '新→旧' },
]

export const PlannerPanel = memo(function PlannerPanel({
  start,
  goal,
  cut,
  onUpdateMachine,
  onToggleVersionDirection,
  onUpdateStartRandomTab,
  onUpdateGoal,
  onSwap,
  onOpenPicker,
}: {
  start: Point
  goal: Goal
  cut: string
  onUpdateMachine: (f: number, s: number, r: number) => void
  onToggleVersionDirection: () => void
  onUpdateStartRandomTab: (tabIdx: number) => void
  onUpdateGoal: (next: Goal) => void
  onSwap: () => void
  onOpenPicker: (which: 'start' | 'goal') => void
}) {
  const { catalog, songs, cs, T, views, chartsBySong, songIdOf, chart, tabName, title } = useCatalog()
  const [swappedTick, setSwappedTick] = useState(0)
  const [diffAnimate, setDiffAnimate] = useState(false)
  const [originDragDiff, setOriginDragDiff] = useState<number | null>(null)
  const [goalDragSlot, setGoalDragSlot] = useState<number | null>(null)
  const originRailRef = useRef<HTMLDivElement>(null)
  const originDraggingRef = useRef(false)
  const goalDraggingRef = useRef(false)
  const goalMovedRef = useRef(false)

  // Goal difficulty variable-width rail (44px "不限" + 5 equal columns)
  const goalDiffRailRef = useRef<HTMLDivElement>(null)
  const goalDiffBtnRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [goalDiffRect, setGoalDiffRect] = useState<{ left: number; width: number } | null>(null)

  const { f, s, r } = start
  const startSongId = songIdOf(start)
  const startIsRandom = startSongId < 0
  const startChart = chart(start)
  const startDiff = r >> 1
  const startPref = r % 2
  const effectiveOriginDiff = startChart ? startChart.d : startDiff
  const shownOriginDiff = originDragDiff ?? effectiveOriginDiff

  const goalCharts = chartsBySong[goal.i] ?? []

  const goalChart =
    goal.d < 0
      ? undefined
      : cs[views[goal.d * 2 + (goal.b < 0 ? startPref : goal.b)][goal.i]]
  const displayGoalChart = goalChart && goalChart.d === goal.d ? goalChart : undefined

  const findGoalChart = (diff: number): Chart | undefined => {
    if (goal.b >= 0) {
      return goalCharts.find((c) => c.d === diff && c.b === goal.b)
    }
    return (
      goalCharts.find((c) => c.d === diff && c.b === startPref) ??
      goalCharts.find((c) => c.d === diff)
    )
  }

  const goalHasStd = useMemo(() => goalCharts.some((c) => c.b === 0), [goalCharts])
  const goalHasDx = useMemo(() => goalCharts.some((c) => c.b === 1), [goalCharts])

  const goalTypeOptions = useMemo<SegmentedOption<string>[]>(
    () => [
      { value: '-1', label: '不限' },
      {
        value: '0',
        label: types[0],
        disabled: !goalHasStd,
        activeClassName: 'bg-[var(--type-std-solid)]',
        idleClassName: 'hover:text-[var(--type-std-fg)]',
      },
      {
        value: '1',
        label: types[1],
        disabled: !goalHasDx,
        activeClassName: 'dx-rainbow',
        idleClassName: 'hover:text-[var(--type-dx-fg)]',
      },
    ],
    [goalHasStd, goalHasDx],
  )

  const goalActiveSlot = goal.d + 1 // 0 = 不限, 1..5 = BAS..Re:M
  const shownGoalSlot = goalDragSlot ?? goalActiveSlot
  const shownGoalDiff = shownGoalSlot - 1

  const originDiffEnabled = (d: number) => {
    if (startIsRandom) return false
    const viewIdx = views[d * 2 + startPref]?.[startSongId] ?? -1
    const viewChart = viewIdx >= 0 ? cs[viewIdx] : undefined
    return Boolean(viewChart && viewChart.d === d)
  }

  const resolveOriginSlot = (clientX: number): number | null => {
    const el = originRailRef.current
    if (!el) return null
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return null
    const raw = Math.max(0, Math.min(4, Math.floor(((clientX - rect.left) / rect.width) * 5)))
    if (originDiffEnabled(raw)) return raw
    for (let delta = 1; delta <= 4; delta++) {
      if (raw - delta >= 0 && originDiffEnabled(raw - delta)) return raw - delta
      if (raw + delta <= 4 && originDiffEnabled(raw + delta)) return raw + delta
    }
    return null
  }

  const goalSlotEnabled = (slot: number) => {
    if (slot === 0) return true
    return Boolean(findGoalChart(slot - 1))
  }

  const resolveGoalSlot = (clientX: number): number | null => {
    const btns = goalDiffBtnRefs.current
    let raw = 0
    for (let i = 0; i < 6; i++) {
      const btn = btns[i]
      if (!btn) continue
      const rect = btn.getBoundingClientRect()
      if (clientX < rect.left) {
        raw = Math.max(0, i - 1)
        break
      }
      raw = i
      if (clientX <= rect.right) break
    }
    if (goalSlotEnabled(raw)) return raw
    for (let delta = 1; delta <= 5; delta++) {
      if (raw - delta >= 0 && goalSlotEnabled(raw - delta)) return raw - delta
      if (raw + delta <= 5 && goalSlotEnabled(raw + delta)) return raw + delta
    }
    return null
  }

  useLayoutEffect(() => {
    const measure = () => {
      const btn = goalDiffBtnRefs.current[shownGoalSlot]
      if (!btn || btn.offsetWidth === 0) return
      const left = btn.offsetLeft
      const width = btn.offsetWidth
      setGoalDiffRect((prev) =>
        prev && prev.left === left && prev.width === width ? prev : { left, width },
      )
    }
    measure()
    if (!diffAnimate) {
      const raf = requestAnimationFrame(() => setDiffAnimate(true))
      const el = goalDiffRailRef.current
      if (!el || typeof ResizeObserver === 'undefined') return () => cancelAnimationFrame(raf)
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      return () => {
        cancelAnimationFrame(raf)
        ro.disconnect()
      }
    }
    const el = goalDiffRailRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [shownGoalSlot, diffAnimate])

  const randomTabOptions = useMemo<SelectOption[]>(
    () =>
      startIsRandom
        ? oneOrder(catalog, f, s, r, cut)
            .map((group, idx) => (group.length ? { value: String(idx), label: T[f][idx] } : null))
            .filter((x): x is SelectOption => x !== null)
        : [],
    [startIsRandom, catalog, f, s, r, cut, T],
  )

  const handleGoalTypeChange = (nextVal: string) => {
    const nextType = Number(nextVal)
    if (nextType < 0) {
      onUpdateGoal({ ...goal, b: -1 })
      return
    }
    const keepDiff =
      goal.d < 0 || goalCharts.some((c) => c.b === nextType && c.d === goal.d)
    onUpdateGoal({ ...goal, b: nextType, d: keepDiff ? goal.d : -1 })
  }

  const handleSwapClick = () => {
    if (startIsRandom) return
    setSwappedTick((n) => n + 1)
    onSwap()
  }

  return (
    <section
      aria-label="选曲与机台设置"
      className="min-w-0 rounded-2xl bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5 lg:max-h-full lg:overflow-y-auto"
    >
      {/* Zero-dropdown GPU-Composited Segmented Machine Controls */}
      <div className="space-y-3 pb-1">
        <div className="space-y-1.5">
          <div className="flex h-6 items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--fg-muted)]">机台分类</span>
            {f === 3 && (
              <SegmentedControl
                ariaLabel="版本排序方向"
                size="2xs"
                value={catalog.oldFirst ? 'old' : 'new'}
                options={VERSION_DIR_OPTIONS}
                onChange={(v) => {
                  if ((v === 'old') !== Boolean(catalog.oldFirst)) onToggleVersionDirection()
                }}
                className="anim-fade"
              />
            )}
          </div>
          <SegmentedControl
            ariaLabel="机台分类方式"
            size="sm"
            fullWidth
            value={String(f)}
            options={FILTER_OPTIONS}
            onChange={(v) => onUpdateMachine(Number(v), s, r)}
          />
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-[var(--fg-muted)]">机台排序</span>
          <SegmentedControl
            ariaLabel="机台排序方式"
            size="sm"
            fullWidth
            value={String(s)}
            options={SORT_OPTIONS}
            onChange={(v) => onUpdateMachine(f, Number(v), r)}
          />
        </div>
      </div>

      {/* Origin */}
      <div key={`start-${swappedTick}`} className={swappedTick > 0 ? 'anim-swap pt-5' : 'pt-5'}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)]">
            <LocateFixed size={13} strokeWidth={2} className="text-[var(--fg-muted)]" />
            <span>起点</span>
          </div>
          {!startIsRandom && (
            <SegmentedControl
              ariaLabel="起点谱型偏好"
              size="xs"
              value={String(startPref)}
              options={START_TYPE_OPTIONS}
              onChange={(v) => onUpdateMachine(f, s, (r & ~1) + Number(v))}
            />
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenPicker('start')}
          aria-label={`选择起点歌曲，当前 ${title(startSongId)}`}
          className="group mt-2 flex w-full items-center gap-3 rounded-xl bg-[var(--bg-subtle)]/55 p-2.5 text-left transition-[background-color,transform] duration-150 hover:bg-[var(--bg-subtle)] active:scale-[0.994]"
        >
          <Jacket songId={startSongId} size={52} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-semibold tracking-[-0.015em] text-[var(--fg-primary)] transition-colors group-hover:text-[var(--accent-fg)]">
              {title(startSongId)}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--fg-muted)]">
              {startIsRandom ? (
                <span className="truncate">{tabName(start)} · 组尾</span>
              ) : (
                <>
                  <span className="min-w-0 truncate">{songs[startSongId].artist || '—'}</span>
                  <span className="inline-flex shrink-0 items-center rounded-[5px] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10.5px] leading-none font-medium text-[var(--fg-secondary)]">
                    {T[3][songs[startSongId].v]}
                  </span>
                </>
              )}
            </div>
            {!startIsRandom && (
              <div className="mt-1.5 flex h-[18px] flex-nowrap items-center gap-1 overflow-hidden text-[11px] text-[var(--fg-muted)]">
                {startChart && <ChartBadge chart={startChart} compact showRating />}
                <span className="tnum inline-flex shrink-0 items-center rounded-[5px] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10.5px] leading-none font-medium text-[var(--fg-secondary)]">
                  {songs[startSongId].bpm} BPM
                </span>
              </div>
            )}
          </div>
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-[var(--fg-muted)] transition-colors duration-150 group-hover:text-[var(--fg-primary)]">
            <Search size={15} />
          </span>
        </button>

        {/* Origin Difficulty Spring Capsule Rail */}
        <div className="mt-2.5">
          {startIsRandom ? (
            <SelectField
              ariaLabel="选择 RANDOM 所在分组"
              compact
              value={String(~start.e)}
              options={randomTabOptions}
              onChange={(v) => onUpdateStartRandomTab(Number(v))}
              className="w-full"
            />
          ) : (
            <div
              ref={originRailRef}
              role="group"
              aria-label="起点难度"
              onPointerDown={(e) => {
                if (e.pointerType === 'mouse' && e.button !== 0) return
                const slot = resolveOriginSlot(e.clientX)
                if (slot == null) return
                originDraggingRef.current = true
                e.currentTarget.setPointerCapture(e.pointerId)
                setOriginDragDiff(slot)
              }}
              onPointerMove={(e) => {
                if (!originDraggingRef.current) return
                const slot = resolveOriginSlot(e.clientX)
                if (slot != null) setOriginDragDiff((prev) => (prev === slot ? prev : slot))
              }}
              onPointerUp={(e) => {
                if (!originDraggingRef.current) return
                originDraggingRef.current = false
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId)
                }
                const finalSlot = resolveOriginSlot(e.clientX) ?? originDragDiff
                setOriginDragDiff(null)
                if (finalSlot != null && finalSlot !== effectiveOriginDiff) {
                  onUpdateMachine(f, s, finalSlot * 2 + startPref)
                }
              }}
              onPointerCancel={() => {
                originDraggingRef.current = false
                setOriginDragDiff(null)
              }}
              className="diff-rail-bg relative grid touch-none grid-cols-5 rounded-xl p-[3px] select-none"
            >
              {/* Pure GPU-composited sliding difficulty capsule */}
              <span
                aria-hidden="true"
                style={{
                  top: 3,
                  bottom: 3,
                  left: 3,
                  width: 'calc((100% - 6px) / 5)',
                  transform: `translate3d(${shownOriginDiff * 100}%, 0, 0)`,
                }}
                className={cn(
                  'pointer-events-none absolute rounded-[9px] will-change-transform motion-reduce:transition-none',
                  diffAnimate &&
                    'transition-[transform,background-color,box-shadow] duration-[200ms] ease-[cubic-bezier(0.22,1.06,0.36,1)]',
                  DIFF_PILL_BG[shownOriginDiff],
                )}
              />

              {diffs.map((diffName, d) => {
                const viewIdx = views[d * 2 + startPref]?.[startSongId] ?? -1
                const viewChart = viewIdx >= 0 ? cs[viewIdx] : undefined
                const c = viewChart && viewChart.d === d ? viewChart : undefined
                const active = shownOriginDiff === d
                const disabled = !c
                const lvText = c ? T[2][c.l] : '—'

                return (
                  <button
                    key={diffName}
                    type="button"
                    disabled={disabled}
                    aria-label={`${diffName} ${c ? `Lv ${lvText}` : '无谱面'}`}
                    aria-pressed={active}
                    onClick={(e) => {
                      if (e.detail === 0) onUpdateMachine(f, s, d * 2 + startPref)
                    }}
                    className={cn(
                      'relative z-10 flex flex-col items-center justify-center rounded-[9px] py-1.5 leading-none select-none transition-colors duration-150 disabled:pointer-events-none disabled:opacity-30',
                      active
                        ? d === 4
                          ? 'text-[var(--diff-4-solid-fg)]'
                          : 'text-white'
                        : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]',
                    )}
                  >
                    <span className="text-[9.5px] font-semibold tracking-[0.02em]">
                      <span className={active ? 'opacity-95' : 'opacity-80'}>{DIFF_LABELS[d]}</span>
                    </span>
                    <span className="tnum mt-1 text-[12px] font-bold">{lvText}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Optically compensated divider + swap (extra top margin offsets Goal header whitespace below) */}
      <div className="mt-5 mb-2.5 flex items-center gap-3">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[var(--border-subtle)]/80" />
        <button
          type="button"
          disabled={startIsRandom}
          onClick={handleSwapClick}
          aria-label="交换起点和目标"
          title="交换起点和目标"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--fg-secondary)] transition-[background-color,color,transform] duration-150 hover:bg-[var(--bg-hover)] hover:text-[var(--fg-primary)] active:scale-90 disabled:opacity-40"
        >
          <ArrowDownUp
            size={15}
            style={{ transform: `rotate(${swappedTick * 180}deg)` }}
            className="transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
          />
        </button>
        <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[var(--border-subtle)]/80" />
      </div>

      {/* Goal */}
      <div key={`goal-${swappedTick}`} className={swappedTick > 0 ? 'anim-swap' : undefined}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)]">
            <Flag size={13} strokeWidth={2} className="text-[var(--fg-muted)]" />
            <span>目标</span>
          </div>
          <SegmentedControl
            ariaLabel="目标谱型限制"
            size="xs"
            value={String(goal.b)}
            options={goalTypeOptions}
            onChange={handleGoalTypeChange}
          />
        </div>

        <button
          type="button"
          onClick={() => onOpenPicker('goal')}
          aria-label={`选择目标歌曲，当前 ${title(goal.i)}`}
          className="group mt-2 flex w-full items-center gap-3 rounded-xl bg-[var(--bg-subtle)]/55 p-2.5 text-left transition-[background-color,transform] duration-150 hover:bg-[var(--bg-subtle)] active:scale-[0.994]"
        >
          <Jacket songId={goal.i} size={52} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-semibold tracking-[-0.015em] text-[var(--fg-primary)] transition-colors group-hover:text-[var(--accent-fg)]">
              {title(goal.i)}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--fg-muted)]">
              <span className="min-w-0 truncate">{songs[goal.i].artist || '—'}</span>
              <span className="inline-flex shrink-0 items-center rounded-[5px] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10.5px] leading-none font-medium text-[var(--fg-secondary)]">
                {T[3][songs[goal.i].v]}
              </span>
            </div>
            <div className="mt-1.5 flex h-[18px] flex-nowrap items-center gap-1 overflow-hidden text-[11px] text-[var(--fg-muted)]">
              {displayGoalChart && <ChartBadge chart={displayGoalChart} compact showRating />}
              <span className="tnum inline-flex shrink-0 items-center rounded-[5px] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10.5px] leading-none font-medium text-[var(--fg-secondary)]">
                {songs[goal.i].bpm} BPM
              </span>
              {!displayGoalChart && (
                <span className="inline-flex min-w-0 items-center truncate rounded-[5px] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10.5px] leading-none font-medium text-[var(--fg-secondary)]">
                  {T[0][songs[goal.i].g]}
                </span>
              )}
            </div>
          </div>
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-[var(--fg-muted)] transition-colors duration-150 group-hover:text-[var(--fg-primary)]">
            <Search size={15} />
          </span>
        </button>

        {/* Goal Difficulty GPU-Composited Capsule Rail (不限 + 5 difficulties) */}
        <div
          ref={goalDiffRailRef}
          role="group"
          aria-label="目标难度限制"
          onPointerDown={(e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return
            const slot = resolveGoalSlot(e.clientX)
            if (slot == null) return
            goalDraggingRef.current = true
            goalMovedRef.current = false
            e.currentTarget.setPointerCapture(e.pointerId)
            setGoalDragSlot(slot)
          }}
          onPointerMove={(e) => {
            if (!goalDraggingRef.current) return
            const slot = resolveGoalSlot(e.clientX)
            if (slot != null) {
              setGoalDragSlot((prev) => {
                if (prev !== slot) goalMovedRef.current = true
                return prev === slot ? prev : slot
              })
            }
          }}
          onPointerUp={(e) => {
            if (!goalDraggingRef.current) return
            goalDraggingRef.current = false
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId)
            }
            const finalSlot = resolveGoalSlot(e.clientX) ?? goalDragSlot
            const wasDrag = goalMovedRef.current
            goalMovedRef.current = false
            setGoalDragSlot(null)
            if (finalSlot != null) {
              const nextD =
                !wasDrag && finalSlot === goalActiveSlot && goal.d >= 0 ? -1 : finalSlot - 1
              if (nextD !== goal.d) onUpdateGoal({ ...goal, d: nextD })
            }
          }}
          onPointerCancel={() => {
            goalDraggingRef.current = false
            goalMovedRef.current = false
            setGoalDragSlot(null)
          }}
          className="diff-rail-goal-bg relative mt-2.5 grid touch-none grid-cols-[44px_repeat(5,minmax(0,1fr))] rounded-xl p-[3px] select-none"
        >
          <span
            aria-hidden="true"
            style={
              goalDiffRect
                ? {
                    top: 3,
                    bottom: 3,
                    left: 0,
                    width: goalDiffRect.width,
                    transform: `translate3d(${goalDiffRect.left}px, 0, 0)`,
                  }
                : { opacity: 0 }
            }
            className={cn(
              'pointer-events-none absolute rounded-[9px] will-change-transform',
              diffAnimate &&
                'transition-[transform,width,background-color,box-shadow] duration-[200ms] ease-[cubic-bezier(0.22,1.06,0.36,1)]',
              shownGoalDiff === -1
                ? 'bg-[var(--bg-surface)] shadow-xs dark:bg-[var(--bg-active)]'
                : DIFF_PILL_BG[shownGoalDiff],
            )}
          />

          <button
            ref={(el) => {
              goalDiffBtnRefs.current[0] = el
            }}
            type="button"
            aria-pressed={shownGoalDiff === -1}
            onClick={(e) => {
              if (e.detail === 0) onUpdateGoal({ ...goal, d: -1 })
            }}
            className={cn(
              'relative z-10 flex items-center justify-center rounded-[9px] py-1.5 text-[11.5px] font-semibold select-none transition-colors duration-150',
              shownGoalDiff === -1
                ? 'text-[var(--fg-primary)]'
                : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]',
            )}
          >
            <span>不限</span>
          </button>

          {diffs.map((diffName, d) => {
            const c = findGoalChart(d)
            const active = shownGoalDiff === d
            const disabled = !c
            const lvText = c ? T[2][c.l] : '—'

            return (
              <button
                key={diffName}
                ref={(el) => {
                  goalDiffBtnRefs.current[d + 1] = el
                }}
                type="button"
                disabled={disabled}
                aria-label={`目标 ${diffName} ${c ? `Lv ${lvText}` : '无谱面'}`}
                aria-pressed={active}
                onClick={(e) => {
                  if (e.detail === 0) onUpdateGoal({ ...goal, d: active ? -1 : d })
                }}
                className={cn(
                  'relative z-10 flex flex-col items-center justify-center rounded-[9px] py-1.5 leading-none select-none transition-colors duration-150 disabled:pointer-events-none disabled:opacity-30',
                  active
                    ? d === 4
                      ? 'text-[var(--diff-4-solid-fg)]'
                      : 'text-white'
                    : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]',
                )}
              >
                <span className="text-[9.5px] font-semibold tracking-[0.02em]">
                  <span className={active ? 'opacity-95' : 'opacity-80'}>{DIFF_LABELS[d]}</span>
                </span>
                <span className="tnum mt-1 text-[12px] font-bold">{lvText}</span>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
})
