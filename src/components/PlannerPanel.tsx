import { useState } from 'react'
import { m } from 'motion/react'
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

const SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.82,
}

const FILTER_ICONS = [LayoutGrid, Type, BarChart3, History, ListMusic] as const
const SORT_ICONS = [ArrowDownAZ, Signal, Calendar, Activity] as const

const DIFF_PILL_BG = [
  'bg-[var(--diff-0-solid)] shadow-2xs',
  'bg-[var(--diff-1-solid)] shadow-2xs',
  'bg-[var(--diff-2-solid)] shadow-2xs',
  'bg-[var(--diff-3-solid)] shadow-2xs',
  // Re:MASTER: unmistakable maimai purple-on-white (紫白)
  'bg-[var(--diff-4-solid)] ring-[1.5px] ring-inset ring-[var(--diff-4-border)] shadow-[0_1px_6px_rgb(168_85_247/0.22)]',
] as const

export function PlannerPanel({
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
  const { catalog, songs, cs, T, views, songIdOf, chart, tabName, title } = useCatalog()
  const [swappedTick, setSwappedTick] = useState(0)

  const { f, s, r } = start
  const startSongId = songIdOf(start)
  const startIsRandom = startSongId < 0
  const startChart = chart(start)
  const startDiff = r >> 1
  const startPref = r % 2

  const goalChart =
    goal.d < 0
      ? undefined
      : cs[views[goal.d * 2 + (goal.b < 0 ? startPref : goal.b)][goal.i]]
  const displayGoalChart = goalChart && goalChart.d === goal.d ? goalChart : undefined

  const findChart = (
    songId: number,
    diff: number,
    preferredType: number,
    strictType: boolean,
  ): Chart | undefined => {
    if (songId < 0) return undefined
    if (strictType && preferredType >= 0) {
      return cs.find((c) => c.i === songId && c.d === diff && c.b === preferredType)
    }
    const pref = preferredType >= 0 ? preferredType : startPref
    return (
      cs.find((c) => c.i === songId && c.d === diff && c.b === pref) ??
      cs.find((c) => c.i === songId && c.d === diff)
    )
  }

  const goalHasStd = cs.some((c) => c.i === goal.i && c.b === 0)
  const goalHasDx = cs.some((c) => c.i === goal.i && c.b === 1)

  const filterOptions: SegmentedOption<string>[] = FILTER_SHORT.map((label, idx) => {
    const Icon = FILTER_ICONS[idx]
    return {
      value: String(idx),
      label,
      icon: <Icon size={12} strokeWidth={1.9} />,
    }
  })

  const sortOptions: SegmentedOption<string>[] = SORT_SHORT.map((label, idx) => {
    const Icon = SORT_ICONS[idx]
    return {
      value: String(idx),
      label,
      icon: <Icon size={12} strokeWidth={1.9} />,
    }
  })

  const startTypeOptions: SegmentedOption<string>[] = [
    {
      value: '0',
      label: types[0],
      activeClassName: 'bg-[var(--type-std-solid)]',
      idleClassName: 'hover:text-[var(--type-std-fg)]',
    },
    {
      value: '1',
      label: types[1],
      activeClassName: 'bg-[var(--type-dx-solid)]',
      idleClassName: 'hover:text-[var(--type-dx-fg)]',
    },
  ]

  const goalTypeOptions: SegmentedOption<string>[] = [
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
      activeClassName: 'bg-[var(--type-dx-solid)]',
      idleClassName: 'hover:text-[var(--type-dx-fg)]',
    },
  ]

  const randomTabOptions: SelectOption[] = startIsRandom
    ? oneOrder(catalog, f, s, r, cut)
        .map((group, idx) => (group.length ? { value: String(idx), label: T[f][idx] } : null))
        .filter((x): x is SelectOption => x !== null)
    : []

  const handleGoalTypeChange = (nextVal: string) => {
    const nextType = Number(nextVal)
    if (nextType < 0) {
      onUpdateGoal({ ...goal, b: -1 })
      return
    }
    const keepDiff =
      goal.d < 0 || cs.some((c) => c.i === goal.i && c.b === nextType && c.d === goal.d)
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
      className="min-w-0 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5 lg:sticky lg:top-[76px]"
    >
      {/* Zero-dropdown Spring Segmented Machine Controls */}
      <div className="space-y-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="space-y-1.5">
          <div className="flex h-6 items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--fg-muted)]">机台分类</span>
            {f === 3 && (
              <SegmentedControl
                layoutId="version-direction-pill"
                ariaLabel="版本排序方向"
                size="2xs"
                value={catalog.oldFirst ? 'old' : 'new'}
                options={[
                  { value: 'old', label: '旧→新' },
                  { value: 'new', label: '新→旧' },
                ]}
                onChange={(v) => {
                  if ((v === 'old') !== Boolean(catalog.oldFirst)) onToggleVersionDirection()
                }}
                className="anim-fade"
              />
            )}
          </div>
          <SegmentedControl
            layoutId="machine-filter-rail"
            ariaLabel="机台分类方式"
            size="sm"
            fullWidth
            value={String(f)}
            options={filterOptions}
            onChange={(v) => onUpdateMachine(Number(v), s, r)}
          />
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-[var(--fg-muted)]">机台排序</span>
          <SegmentedControl
            layoutId="machine-sort-rail"
            ariaLabel="机台排序方式"
            size="sm"
            fullWidth
            value={String(s)}
            options={sortOptions}
            onChange={(v) => onUpdateMachine(f, Number(v), r)}
          />
        </div>
      </div>

      {/* Origin */}
      <div key={`start-${swappedTick}`} className={swappedTick > 0 ? 'anim-swap pt-4' : 'pt-4'}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)]">
            <LocateFixed size={13} strokeWidth={2} className="text-[var(--fg-muted)]" />
            <span>起点</span>
          </div>
          {!startIsRandom && (
            <SegmentedControl
              layoutId="origin-chart-type"
              ariaLabel="起点谱型偏好"
              size="xs"
              value={String(startPref)}
              options={startTypeOptions}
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
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--fg-muted)]">
              {startIsRandom ? (
                <span className="truncate">{tabName(start)} · 组尾</span>
              ) : (
                <>
                  <span className="min-w-0 truncate">{songs[startSongId].artist || '—'}</span>
                  <span className="shrink-0 opacity-45">·</span>
                  <span className="shrink-0">{T[3][songs[startSongId].v]}</span>
                </>
              )}
            </div>
            {!startIsRandom && (
              <div className="mt-1.5 flex h-[18px] flex-nowrap items-center gap-1.5 overflow-hidden text-[11px] text-[var(--fg-muted)]">
                {startChart && <ChartBadge chart={startChart} compact showRating />}
                <span className="tnum shrink-0">{songs[startSongId].bpm} BPM</span>
              </div>
            )}
          </div>
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-[var(--fg-muted)] transition-[color,transform] duration-150 group-hover:scale-105 group-hover:text-[var(--fg-primary)]">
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
              role="group"
              aria-label="起点难度"
              className="grid grid-cols-5 rounded-xl bg-[var(--bg-subtle)] p-[3px]"
            >
              {diffs.map((diffName, d) => {
                const viewIdx = views[d * 2 + startPref]?.[startSongId] ?? -1
                const viewChart = viewIdx >= 0 ? cs[viewIdx] : undefined
                const c = viewChart && viewChart.d === d ? viewChart : undefined
                const effectiveDiff = startChart ? startChart.d : startDiff
                const active = effectiveDiff === d
                const disabled = !c
                const lvText = c ? T[2][c.l] : '—'

                return (
                  <button
                    key={diffName}
                    type="button"
                    disabled={disabled}
                    aria-label={`${diffName} ${c ? `Lv ${lvText}` : '无谱面'}`}
                    aria-pressed={active}
                    onClick={() => onUpdateMachine(f, s, d * 2 + startPref)}
                    className={cn(
                      'relative flex flex-col items-center justify-center rounded-[9px] py-1.5 leading-none select-none transition-colors duration-150 disabled:pointer-events-none disabled:opacity-30',
                      active
                        ? d === 4
                          ? 'text-[var(--diff-4-solid-fg)]'
                          : 'text-white'
                        : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]',
                    )}
                  >
                    {active && (
                      <m.span
                        layoutId="origin-diff-capsule"
                        transition={SPRING}
                        style={{ borderRadius: 9 }}
                        aria-hidden="true"
                        className={cn('absolute inset-0 rounded-[9px]', DIFF_PILL_BG[d])}
                      />
                    )}
                    <span className="relative z-10 text-[9.5px] font-semibold tracking-[0.02em]">
                      <span className={active ? 'opacity-95' : 'opacity-80'}>{DIFF_LABELS[d]}</span>
                    </span>
                    <span className="tnum relative z-10 mt-1 text-[12px] font-bold">{lvText}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Divider + Swap */}
      <div className="relative my-5.5 flex items-center justify-center">
        <div className="h-px w-full bg-[var(--border-subtle)]" />
        <button
          type="button"
          disabled={startIsRandom}
          onClick={handleSwapClick}
          aria-label="交换起点和目标"
          title="交换起点和目标"
          className="absolute inline-flex size-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-secondary)] transition-[background-color,border-color,color,transform] duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg-primary)] active:scale-90 disabled:opacity-40"
        >
          <ArrowDownUp
            size={15}
            style={{ transform: `rotate(${swappedTick * 180}deg)` }}
            className="transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
          />
        </button>
      </div>

      {/* Goal */}
      <div key={`goal-${swappedTick}`} className={swappedTick > 0 ? 'anim-swap' : undefined}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)]">
            <Flag size={13} strokeWidth={2} className="text-[var(--fg-muted)]" />
            <span>目标</span>
          </div>
          <SegmentedControl
            layoutId="goal-chart-type"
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
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--fg-muted)]">
              <span className="min-w-0 truncate">{songs[goal.i].artist || '—'}</span>
              <span className="shrink-0 opacity-45">·</span>
              <span className="shrink-0">{T[3][songs[goal.i].v]}</span>
            </div>
            <div className="mt-1.5 flex h-[18px] flex-nowrap items-center gap-1.5 overflow-hidden text-[11px] text-[var(--fg-muted)]">
              {displayGoalChart && <ChartBadge chart={displayGoalChart} compact showRating />}
              <span className="tnum shrink-0">{songs[goal.i].bpm} BPM</span>
              {!displayGoalChart && (
                <>
                  <span className="shrink-0 opacity-45">·</span>
                  <span className="min-w-0 truncate">{T[0][songs[goal.i].g]}</span>
                </>
              )}
            </div>
          </div>
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-[var(--fg-muted)] transition-[color,transform] duration-150 group-hover:scale-105 group-hover:text-[var(--fg-primary)]">
            <Search size={15} />
          </span>
        </button>

        {/* Goal Difficulty Spring Capsule Rail (不限 + 5 difficulties) */}
        <div
          role="group"
          aria-label="目标难度限制"
          className="mt-2.5 grid grid-cols-[44px_repeat(5,minmax(0,1fr))] rounded-xl bg-[var(--bg-subtle)] p-[3px]"
        >
          <button
            type="button"
            aria-pressed={goal.d === -1}
            onClick={() => onUpdateGoal({ ...goal, d: -1 })}
            className={cn(
              'relative flex items-center justify-center rounded-[9px] py-1.5 text-[11.5px] font-semibold select-none transition-colors duration-150',
              goal.d === -1
                ? 'text-[var(--fg-primary)]'
                : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]',
            )}
          >
            {goal.d === -1 && (
              <m.span
                layoutId="goal-diff-capsule"
                transition={SPRING}
                style={{ borderRadius: 9 }}
                aria-hidden="true"
                className="absolute inset-0 rounded-[9px] bg-[var(--bg-surface)] shadow-xs dark:bg-[var(--bg-active)]"
              />
            )}
            <span className="relative z-10">不限</span>
          </button>

          {diffs.map((diffName, d) => {
            const c = findChart(goal.i, d, goal.b, goal.b >= 0)
            const active = goal.d === d
            const disabled = !c
            const lvText = c ? T[2][c.l] : '—'

            return (
              <button
                key={diffName}
                type="button"
                disabled={disabled}
                aria-label={`目标 ${diffName} ${c ? `Lv ${lvText}` : '无谱面'}`}
                aria-pressed={active}
                onClick={() => onUpdateGoal({ ...goal, d: active ? -1 : d })}
                className={cn(
                  'relative flex flex-col items-center justify-center rounded-[9px] py-1.5 leading-none select-none transition-colors duration-150 disabled:pointer-events-none disabled:opacity-30',
                  active
                    ? d === 4
                      ? 'text-[var(--diff-4-solid-fg)]'
                      : 'text-white'
                    : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]',
                )}
              >
                {active && (
                  <m.span
                    layoutId="goal-diff-capsule"
                    transition={SPRING}
                    style={{ borderRadius: 9 }}
                    aria-hidden="true"
                    className={cn('absolute inset-0 rounded-[9px]', DIFF_PILL_BG[d])}
                  />
                )}
                <span className="relative z-10 text-[9.5px] font-semibold tracking-[0.02em]">
                  <span className={active ? 'opacity-95' : 'opacity-80'}>{DIFF_LABELS[d]}</span>
                </span>
                <span className="tnum relative z-10 mt-1 text-[12px] font-bold">{lvText}</span>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
