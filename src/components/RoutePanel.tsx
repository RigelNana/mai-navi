import { memo, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Flag,
  ListChecks,
  LocateFixed,
  Minus,
  Navigation,
  Plus,
  Repeat2,
  RotateCcw,
  Route as RouteIcon,
  SlidersHorizontal,
} from 'lucide-react'
import { oneOrder, tOf, type Catalog, type Point, type Route, type Rules } from '@/model'
import { OP_LABELS, useCatalog, type RouteStepGroup } from '@/lib/catalog'
import { cn } from '@/lib/utils'
import { Button } from './ui/button'
import { Jacket } from './ui/jacket'
import { ChartBadge } from './ui/chart-badge'
import { SmoothCollapse } from './ui/collapse'
import { ModalDialog } from './ui/dialog'
import { WalkthroughModal } from './WalkthroughModal'
import {
  FilterChip,
  MenuKeyChip,
  MenuSequence,
  ModeChip,
  RandomChip,
  SongLine,
  SortChip,
  TabChip,
} from './RouteBadges'

export { MenuKeyChip }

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

const OP_TINT = [
  'bg-sky-500/12 text-sky-600 dark:bg-sky-400/15 dark:text-sky-400',
  'bg-sky-500/12 text-sky-600 dark:bg-sky-400/15 dark:text-sky-400',
  'bg-indigo-500/12 text-indigo-600 dark:bg-indigo-400/15 dark:text-indigo-400',
  'bg-indigo-500/12 text-indigo-600 dark:bg-indigo-400/15 dark:text-indigo-400',
  'bg-purple-500/12 text-purple-600 dark:bg-purple-400/15 dark:text-purple-400',
  'bg-purple-500/12 text-purple-600 dark:bg-purple-400/15 dark:text-purple-400',
  'bg-orange-500/12 text-orange-600 dark:bg-orange-400/15 dark:text-orange-400',
  'bg-zinc-500/12 text-zinc-700 dark:bg-zinc-400/15 dark:text-zinc-300',
] as const

// Cache oneOrder() per catalog + view so tapping a step to expand never sorts 1,400+ songs on the tap frame.
const orderCacheByCatalog = new WeakMap<Catalog, Map<string, number[][]>>()

function getCachedOrder(catalog: Catalog, f: number, s: number, r: number, cut: string) {
  let map = orderCacheByCatalog.get(catalog)
  if (!map) {
    map = new Map()
    orderCacheByCatalog.set(catalog, map)
  }
  const key = `${f}-${s}-${r}-${cut}`
  let groups = map.get(key)
  if (!groups) {
    groups = oneOrder(catalog, f, s, r, cut)
    map.set(key, groups)
  }
  return groups
}

const StepTrail = memo(function StepTrail({
  step,
  cut,
  full,
  onJumpToPoint,
}: {
  step: RouteStepGroup
  cut: string
  full: boolean
  onJumpToPoint: (pt: Point) => void
}) {
  const { catalog, chart, songIdOf, tabName, describePoint } = useCatalog()

  const trailPositions = useMemo(
    () =>
      step.trail.map((pt) => {
        const groups = getCachedOrder(catalog, pt.f, pt.s, pt.r, cut)
        const tabIdx = tOf(catalog, pt)
        const list = groups[tabIdx] ?? []
        if (pt.e < 0) return list.length + 1
        const pos = list.indexOf(pt.e)
        return pos >= 0 ? pos + 1 : null
      }),
    [step.trail, catalog, cut],
  )

  const fromTab = tabName(step.from)
  const toTab = tabName(step.to)
  const modeChanged = step.from.f !== step.to.f || step.from.s !== step.to.s
  const tabChanged = fromTab !== toTab

  return (
    <div className="pt-2.5 pr-3 pb-3 pl-[56px] text-xs">
      {modeChanged ? (
        <div className="mb-2 flex flex-col items-start gap-1 text-[11px] text-[var(--fg-muted)]">
          <ModeChip f={step.from.f} s={step.from.s} tab={fromTab} />
          <div className="relative flex max-w-full items-center">
            <ArrowRight
              size={11}
              className="pointer-events-none absolute -left-4 shrink-0 opacity-50"
            />
            <ModeChip f={step.to.f} s={step.to.s} tab={toTab} emphasize />
          </div>
        </div>
      ) : tabChanged ? (
        <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
          <ModeChip f={step.to.f} s={step.to.s} />
          <TabChip label={fromTab} />
          <ArrowRight size={11} className="shrink-0 opacity-50" />
          <TabChip label={toTab} emphasize />
        </div>
      ) : (
        <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
          <ModeChip f={step.to.f} s={step.to.s} tab={toTab} />
        </div>
      )}

      <div className="space-y-0.5">
        {step.trail.map((pt, idx) => {
          const pos = trailPositions[idx]
          const ptSongId = songIdOf(pt)
          const ptChart = chart(pt)
          return (
            <div
              key={idx}
              className="-mx-2 flex items-center gap-2 rounded-lg px-2 py-1.5 text-[var(--fg-secondary)] transition-colors hover:bg-[var(--bg-subtle)]/75"
            >
              <div className="min-w-0 flex-1">
                <SongLine
                  songId={ptSongId}
                  chart={ptChart}
                  randomTab={tabName(pt)}
                  full={full}
                  jacketSize={24}
                  titleClassName="text-[var(--fg-primary)]"
                />
              </div>
              {pos != null && (
                <span className="tnum shrink-0 text-[11px] text-[var(--fg-muted)]">#{pos}</span>
              )}
              <button
                type="button"
                onClick={() => onJumpToPoint(pt)}
                title="停在这里，设为起点"
                aria-label={`停在 ${describePoint(pt)}，设为起点`}
                className="inline-flex size-6.5 shrink-0 items-center justify-center rounded-md text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--fg-primary)]"
              >
                <LocateFixed size={13} strokeWidth={2} />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
})

const StepRow = memo(function StepRow({
  step,
  index,
  cut,
  full,
  onJumpToPoint,
}: {
  step: RouteStepGroup
  index: number
  cut: string
  full: boolean
  onJumpToPoint: (pt: Point) => void
}) {
  const { chart, songIdOf, tabName } = useCatalog()
  const [open, setOpen] = useState(false)

  const Icon = OP_ICONS[step.action] ?? SlidersHorizontal
  const fromChart = chart(step.from)
  const landingId = songIdOf(step.to)
  const landingChart = chart(step.to)
  const fromTab = tabName(step.from)
  const toTab = tabName(step.to)
  const tabChanged = fromTab !== toTab

  const renderDetail = () => {
    // 切换分类/排序
    if (step.action === 7) {
      const onlyFilterChanged = step.from.f !== step.to.f && step.from.s === step.to.s
      const onlySortChanged = step.from.s !== step.to.s && step.from.f === step.to.f
      return (
        <div className="flex w-full flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {onlyFilterChanged ? (
              <>
                <FilterChip f={step.from.f} />
                <ArrowRight size={11} className="shrink-0 opacity-50" />
                <FilterChip f={step.to.f} emphasize />
              </>
            ) : onlySortChanged ? (
              <>
                <SortChip s={step.from.s} />
                <ArrowRight size={11} className="shrink-0 opacity-50" />
                <SortChip s={step.to.s} emphasize />
              </>
            ) : (
              <>
                <ModeChip f={step.from.f} s={step.from.s} />
                <ArrowRight size={11} className="shrink-0 opacity-50" />
                <ModeChip f={step.to.f} s={step.to.s} emphasize />
              </>
            )}
          </div>
          {step.to.e < 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <RandomChip tab={toTab} />
            </div>
          )}
        </div>
      )
    }

    // 上一分类 / 下一分类
    if (step.action === 2 || step.action === 3) {
      return (
        <div className="flex w-full flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <TabChip label={fromTab} />
            <ArrowRight size={11} className="shrink-0 opacity-50" />
            <TabChip label={toTab} emphasize />
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <SongLine songId={landingId} chart={landingChart} full={full} />
          </div>
        </div>
      )
    }

    // 降低难度 / 提高难度
    if (step.action === 4 || step.action === 5) {
      return (
        <SongLine
          songId={landingId}
          chart={landingChart}
          fromChart={fromChart}
          transition="diff"
          full={full}
        />
      )
    }

    // 切换谱型
    if (step.action === 6) {
      return (
        <SongLine
          songId={landingId}
          chart={landingChart}
          fromChart={fromChart}
          transition="type"
          full={full}
        />
      )
    }

    // 向左翻曲 / 向右翻曲
    if (step.to.e < 0) {
      return <RandomChip tab={toTab} />
    }
    return (
      <>
        {tabChanged && <TabChip label={toTab} />}
        <SongLine songId={landingId} chart={landingChart} full={full} />
      </>
    )
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="group flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150 hover:bg-[var(--bg-subtle)]/65"
      >
        <span className="tnum mt-2 w-4 shrink-0 text-xs font-medium text-[var(--fg-muted)]">
          {index + 1}
        </span>

        <span
          className={cn(
            'flex size-8.5 shrink-0 items-center justify-center rounded-lg transition-colors duration-150',
            OP_TINT[step.action] ?? OP_TINT[7],
          )}
        >
          <Icon size={16} strokeWidth={1.85} />
        </span>

        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--fg-primary)]">
              {OP_LABELS[step.action]}
            </span>
            {step.action !== 7 && step.cost > 1 && (
              <span className="tnum rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] leading-none font-semibold text-[var(--fg-secondary)]">
                ×{step.cost}
              </span>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--fg-muted)]">
            {renderDetail()}
          </div>

          {step.action === 7 && <MenuSequence keys={step.keys} />}
        </div>

        <div className="mt-1.5 flex shrink-0 items-center gap-2 text-[var(--fg-muted)]">
          <span className="tnum text-xs font-medium">{step.cost} 键</span>
          <ChevronDown
            size={15}
            className={cn(
              'transition-transform duration-200',
              open && 'rotate-180 text-[var(--fg-primary)]',
            )}
          />
        </div>
      </button>

      <SmoothCollapse open={open}>
        <StepTrail step={step} cut={cut} full={full} onJumpToPoint={onJumpToPoint} />
      </SmoothCollapse>
    </div>
  )
})

export const RoutePanel = memo(function RoutePanel({
  className,
  route,
  routeStart,
  routeRules,
  isFetching,
  isError,
  onRetry,
  onArrive,
  onResetFilters,
  onCopied,
}: {
  className?: string
  route: Route | null | undefined
  routeStart: Point
  routeRules: Rules
  isFetching: boolean
  isError: boolean
  onRetry: () => void
  onArrive: (point: Point) => void
  onResetFilters: () => void
  onCopied: () => void
}) {
  const { catalog, songs, chart, title, songIdOf, tabName, modeLabel, describePoint, groupRoute } =
    useCatalog()
  const [copied, setCopied] = useState(false)
  const [walkOpen, setWalkOpen] = useState(false)
  const [fallbackText, setFallbackText] = useState('')
  const [showBusy, setShowBusy] = useState(false)
  const [showFull, setShowFull] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mainavi.routeFull') === '1'
    } catch {
      return false
    }
  })

  const toggleShowFull = () => {
    setShowFull((prev) => {
      const next = !prev
      try {
        localStorage.setItem('mainavi.routeFull', next ? '1' : '0')
      } catch {}
      return next
    })
  }

  useEffect(() => {
    if (!isFetching) {
      setShowBusy(false)
      return
    }
    const timer = window.setTimeout(() => setShowBusy(true), 150)
    return () => window.clearTimeout(timer)
  }, [isFetching])

  const groups = useMemo(
    () => (route ? groupRoute(routeStart, route, routeRules) : []),
    [route, routeStart, routeRules, groupRoute],
  )
  const landing = groups[groups.length - 1]?.to ?? routeStart
  const landingId = songIdOf(landing)
  const landingChart = chart(landing)
  const routeSig = route
    ? `${routeStart.f}-${routeStart.s}-${routeStart.r}-${routeStart.e}-${route.total}-${groups.length}-${landing.e}`
    : 'empty'

  async function handleCopy() {
    if (!route) return
    const lines = [
      `MaiNavi · ${route.total} 次按键（${groups.length} 步）`,
      `${catalog.visible ? '国服 CN1.60' : '日服/国际服'} · ${modeLabel(routeStart)}`,
      `起点：${describePoint(routeStart)}`,
      ...groups.map(
        (g, idx) =>
          `${idx + 1}. ${g.action === 7 ? g.keys.join(' → ') : `${OP_LABELS[g.action]}${g.cost > 1 ? ` × ${g.cost}` : ''}`} ⇒ ${describePoint(g.to)} (${tabName(g.to)})`,
      ),
    ].join('\n')

    try {
      await navigator.clipboard.writeText(lines)
      setCopied(true)
      onCopied()
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setFallbackText(lines)
    }
  }

  return (
    <section
      aria-label="最短路线结果"
      className={cn(
        'relative flex min-w-0 flex-col overflow-hidden rounded-2xl bg-[var(--bg-surface)] shadow-[var(--shadow-card)]',
        className,
      )}
    >
      {showBusy && (
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 z-10 h-[2px] overflow-hidden bg-[var(--bg-subtle)]"
        >
          <div className="anim-progress-bar h-full w-1/3 bg-[var(--accent)]" />
        </div>
      )}

      {/* Pinned Compact Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)]/45 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold tracking-[-0.01em] text-[var(--fg-primary)]">
            <RouteIcon size={15} strokeWidth={2} className="text-[var(--fg-muted)]" />
            <span>最短路线</span>
          </span>
          <div
            key={routeSig}
            className="anim-metric tnum inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 text-xs"
            aria-live="polite"
          >
            <strong className="font-semibold text-[var(--fg-primary)]">
              {route ? `${route.total} 键` : '—'}
            </strong>
            <span className="opacity-30">·</span>
            <span className="font-medium text-[var(--fg-secondary)]">
              {route ? `${groups.length} 步` : '—'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleShowFull}
            aria-pressed={showFull}
            title={showFull ? '当前显示完整难度与定数，点击切回精简' : '显示完整难度名称与定数'}
            className={cn(
              'inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium transition-colors',
              showFull
                ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                : 'bg-[var(--bg-subtle)] text-[var(--fg-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg-primary)]',
            )}
          >
            <ListChecks size={13.5} strokeWidth={2} />
            <span>完整</span>
          </button>

          <Button
            variant="secondary"
            size="sm"
            disabled={!route}
            onClick={handleCopy}
            aria-label="复制路线文本"
          >
            <span key={copied ? 'check' : 'copy'} className="anim-icon-pop inline-flex">
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </span>
            <span>{copied ? '已复制' : '复制'}</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={!route || groups.length === 0}
            onClick={() => setWalkOpen(true)}
          >
            <Navigation size={14} />
            <span>{route && groups.length === 0 ? '已到达' : '开始'}</span>
          </Button>
        </div>
      </div>

      {/* Body */}
      {isError ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
          <p className="text-sm font-medium text-[var(--fg-primary)]">路线计算失败</p>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">请重试或刷新页面</p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
            <RotateCcw size={14} />
            重试
          </Button>
        </div>
      ) : route === null ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
          <p className="text-sm font-medium text-[var(--fg-primary)]">当前限制下无法到达目标</p>
          <p className="mt-1 max-w-xs text-xs text-[var(--fg-muted)]">
            请检查导航设置中是否关闭了切换分类、难度或谱型选项。
          </p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={onResetFilters}>
            恢复默认规则
          </Button>
        </div>
      ) : route === undefined ? (
        <div className="space-y-1 p-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3.5 px-3 py-3">
              <div className="size-8.5 animate-pulse rounded-lg bg-[var(--bg-subtle)]" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-28 animate-pulse rounded bg-[var(--bg-subtle)]" />
                <div className="h-3 w-44 animate-pulse rounded bg-[var(--bg-subtle)]" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div
          className={cn(
            'flex min-h-0 flex-1 flex-col transition-opacity duration-150',
            showBusy && 'opacity-65',
          )}
        >
          {/* Internally scrollable step list */}
          {groups.length > 0 ? (
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5 pr-1.5 [scrollbar-gutter:stable] sm:p-3 sm:pr-2">
              <div className="space-y-0.5">
                {groups.map((step, idx) => (
                  <StepRow
                    key={`${idx}-${step.action}-${step.to.e}`}
                    step={step}
                    index={idx}
                    cut={routeRules.cut}
                    full={showFull}
                    onJumpToPoint={onArrive}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center px-6 py-12 text-center">
              <div>
                <p className="text-sm font-medium text-[var(--fg-primary)]">当前已停在目标歌曲</p>
                <p className="mt-1 text-xs text-[var(--fg-muted)]">无需按键，可直接开始游玩</p>
              </div>
            </div>
          )}

          {/* Pinned Arrival Card */}
          <div className="mx-3 mb-3 flex shrink-0 items-center gap-3 rounded-xl bg-[var(--bg-subtle)]/55 p-3">
            <Jacket songId={landingId} size={46} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--fg-muted)]">
                <Flag size={11} />
                <span>{route.total > 0 ? '到达目标' : '当前位置'}</span>
              </div>
              <div className="mt-0.5 truncate text-[14.5px] font-semibold text-[var(--fg-primary)]">
                {title(landingId)}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--fg-muted)]">
                {landingChart && (
                  <ChartBadge chart={landingChart} compact={!showFull} showRating />
                )}
                {landingId >= 0 && (
                  <span className="hidden truncate sm:inline">{songs[landingId].artist || ''}</span>
                )}
              </div>
            </div>
            {route.total > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onArrive(landing)}
                className="shrink-0 bg-[var(--bg-surface)] shadow-2xs hover:bg-[var(--bg-hover)] dark:bg-[var(--bg-active)] dark:hover:bg-[var(--border-strong)]/60"
              >
                <Check size={14} />
                设为起点
              </Button>
            )}
          </div>
        </div>
      )}

      <WalkthroughModal
        open={walkOpen && groups.length > 0}
        groups={groups}
        onClose={() => setWalkOpen(false)}
        onArrive={(pt) => {
          setWalkOpen(false)
          onArrive(pt)
        }}
      />

      <ModalDialog
        open={Boolean(fallbackText)}
        onClose={() => setFallbackText('')}
        title="复制路线"
        maxWidth="max-w-md"
        bodyClassName="p-5"
      >
        <textarea
          readOnly
          autoFocus
          onFocus={(e) => e.target.select()}
          value={fallbackText}
          className="h-52 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono text-xs text-[var(--fg-primary)] focus:outline-none"
        />
      </ModalDialog>
    </section>
  )
})
