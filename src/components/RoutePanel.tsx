import { memo, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Flag,
  Minus,
  Navigation,
  Plus,
  Repeat2,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react'
import { diffs, oneOrder, tOf, types, type Point, type Route, type Rules } from '@/model'
import { OP_LABELS, useCatalog, type RouteStepGroup } from '@/lib/catalog'
import { cn } from '@/lib/utils'
import { Button } from './ui/button'
import { Jacket } from './ui/jacket'
import { ChartBadge } from './ui/chart-badge'
import { SmoothCollapse } from './ui/collapse'
import { ModalDialog } from './ui/dialog'
import { WalkthroughModal } from './WalkthroughModal'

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

function MenuSequence({ keys }: { keys: string[] }) {
  const grouped: { key: string; count: number }[] = []
  for (const key of keys) {
    const prev = grouped[grouped.length - 1]
    if (prev && prev.key === key) prev.count++
    else grouped.push({ key, count: 1 })
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-[var(--fg-secondary)]">
      {grouped.map((item, idx) => (
        <span key={idx} className="inline-flex items-center gap-1.5">
          {idx > 0 && <ChevronRight size={12} className="text-[var(--fg-muted)] opacity-60" />}
          <span className="font-medium">
            {item.key}
            {item.count > 1 && <span className="tnum ml-0.5 text-[var(--fg-muted)]">×{item.count}</span>}
          </span>
        </span>
      ))}
    </div>
  )
}

function StepTrail({
  step,
  cut,
  onJumpToPoint,
}: {
  step: RouteStepGroup
  cut: string
  onJumpToPoint: (pt: Point) => void
}) {
  const { catalog, songIdOf, tabName, modeLabel, describePoint } = useCatalog()

  const trailPositions = useMemo(() => {
    const orderCache = new Map<string, number[][]>()
    return step.trail.map((pt) => {
      const key = `${pt.f}-${pt.s}-${pt.r}`
      let groups = orderCache.get(key)
      if (!groups) {
        groups = oneOrder(catalog, pt.f, pt.s, pt.r, cut)
        orderCache.set(key, groups)
      }
      const tabIdx = tOf(catalog, pt)
      const list = groups[tabIdx] ?? []
      if (pt.e < 0) return list.length + 1
      const pos = list.indexOf(pt.e)
      return pos >= 0 ? pos + 1 : null
    })
  }, [step.trail, catalog, cut])

  return (
    <div className="pr-3 pb-2.5 pl-[56px] text-xs">
      <div className="mb-1.5 flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-[var(--fg-muted)]">
        <span>
          {modeLabel(step.from)} · {tabName(step.from)}
        </span>
        <ArrowRight size={11} />
        <span className="text-[var(--fg-secondary)]">
          {modeLabel(step.to)} · {tabName(step.to)}
        </span>
      </div>
      <div className="space-y-0.5">
        {step.trail.map((pt, idx) => {
          const pos = trailPositions[idx]
          return (
            <div
              key={idx}
              className="-mx-2 flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[var(--fg-secondary)] transition-colors hover:bg-[var(--bg-subtle)]/75"
            >
              <Jacket songId={songIdOf(pt)} size={24} className="rounded-md" />
              <span className="min-w-0 flex-1 truncate">{describePoint(pt)}</span>
              {pos != null && (
                <span className="tnum shrink-0 text-[11px] text-[var(--fg-muted)]">#{pos}</span>
              )}
              <button
                type="button"
                onClick={() => onJumpToPoint(pt)}
                className="shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-soft)]"
              >
                停在这
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function StepRow({
  step,
  index,
  cut,
  onJumpToPoint,
}: {
  step: RouteStepGroup
  index: number
  cut: string
  onJumpToPoint: (pt: Point) => void
}) {
  const { chart, title, songIdOf, tabName, modeLabel } = useCatalog()
  const [open, setOpen] = useState(false)

  const Icon = OP_ICONS[step.action] ?? SlidersHorizontal
  const fromChart = chart(step.from)
  const landingId = songIdOf(step.to)
  const landingChart = chart(step.to)
  const fromTab = tabName(step.from)
  const toTab = tabName(step.to)
  const tabChanged = fromTab !== toTab

  const renderSubtitle = () => {
    // 切换分类/排序
    if (step.action === 7) {
      return (
        <>
          <span className="inline-flex items-center gap-1">
            <span>{modeLabel(step.from)}</span>
            <ArrowRight size={11} className="shrink-0 opacity-65" />
            <span className="font-medium text-[var(--fg-secondary)]">{modeLabel(step.to)}</span>
          </span>
          <span className="opacity-45">·</span>
          <span className="min-w-0 truncate">
            {step.to.e < 0 ? `落在「${toTab}」组尾 RANDOM` : `落在「${toTab}」`}
          </span>
        </>
      )
    }

    // 上一分类 / 下一分类
    if (step.action === 2 || step.action === 3) {
      return (
        <>
          <span className="inline-flex items-center gap-1">
            <span>{fromTab}</span>
            <ArrowRight size={11} className="shrink-0 opacity-65" />
            <span className="font-medium text-[var(--fg-secondary)]">{toTab}</span>
          </span>
          <span className="opacity-45">·</span>
          <span className="min-w-0 truncate">
            {step.to.e < 0 ? '组尾 RANDOM' : `首曲 ${title(landingId)}`}
          </span>
          {landingChart && <ChartBadge chart={landingChart} compact />}
        </>
      )
    }

    // 降低难度 / 提高难度
    if (step.action === 4 || step.action === 5) {
      return (
        <>
          {fromChart && landingChart && (
            <span className="inline-flex items-center gap-1">
              <span>{diffs[fromChart.d]}</span>
              <ArrowRight size={11} className="shrink-0 opacity-65" />
              <span className="font-medium text-[var(--fg-secondary)]">
                {diffs[landingChart.d]}
              </span>
            </span>
          )}
          <span className="opacity-45">·</span>
          <span className="min-w-0 truncate">{title(landingId)}</span>
          {landingChart && <ChartBadge chart={landingChart} compact />}
        </>
      )
    }

    // 切换谱型
    if (step.action === 6) {
      return (
        <>
          {fromChart && landingChart && (
            <span className="inline-flex items-center gap-1">
              <span>{types[fromChart.b]}</span>
              <ArrowRight size={11} className="shrink-0 opacity-65" />
              <span className="font-medium text-[var(--fg-secondary)]">
                {types[landingChart.b]}
              </span>
            </span>
          )}
          <span className="opacity-45">·</span>
          <span className="min-w-0 truncate">{title(landingId)}</span>
          {landingChart && <ChartBadge chart={landingChart} compact />}
        </>
      )
    }

    // 向左翻曲 / 向右翻曲
    return (
      <>
        {step.to.e < 0 ? (
          <span className="min-w-0 truncate">
            {tabChanged ? `跨至「${toTab}」组尾 RANDOM` : `停在「${toTab}」组尾 RANDOM`}
          </span>
        ) : (
          <>
            <span className="min-w-0 truncate">
              {tabChanged ? `跨至「${toTab}」· ${title(landingId)}` : `停在 ${title(landingId)}`}
            </span>
            {landingChart && <ChartBadge chart={landingChart} compact />}
          </>
        )}
      </>
    )
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="group flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition-colors duration-150 hover:bg-[var(--bg-subtle)]/75"
      >
        <span className="tnum mt-2 w-4 shrink-0 text-xs font-medium text-[var(--fg-muted)]">
          {index + 1}
        </span>

        <span className="flex size-8.5 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--fg-secondary)] transition-colors duration-150 group-hover:bg-[var(--bg-surface)] group-hover:text-[var(--fg-primary)]">
          <Icon size={16} strokeWidth={1.75} />
        </span>

        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-[14.5px] font-semibold tracking-[-0.01em] text-[var(--fg-primary)]">
              {OP_LABELS[step.action]}
            </span>
            {step.action !== 7 && step.cost > 1 && (
              <span className="tnum text-xs font-semibold text-[var(--fg-secondary)]">
                × {step.cost}
              </span>
            )}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--fg-muted)]">
            {renderSubtitle()}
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
        <StepTrail step={step} cut={cut} onJumpToPoint={onJumpToPoint} />
      </SmoothCollapse>
    </div>
  )
}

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

      {/* Pinned Clean Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)]/45 px-5 py-4 sm:px-6 sm:py-5">
        <div>
          <div className="text-xs font-medium text-[var(--fg-muted)]">最短路线</div>
          <div
            key={routeSig}
            className="anim-metric mt-1 flex items-baseline gap-3"
            aria-live="polite"
          >
            <span className="flex items-baseline gap-1">
              <strong className="tnum text-[32px] leading-none font-bold tracking-[-0.03em] text-[var(--fg-primary)] sm:text-[36px]">
                {route ? route.total : '—'}
              </strong>
              <span className="text-xs font-medium text-[var(--fg-secondary)]">次按键</span>
            </span>
            <span className="h-4 w-px bg-[var(--border-subtle)]/65" />
            <span className="flex items-baseline gap-1">
              <strong className="tnum text-xl leading-none font-semibold text-[var(--fg-primary)]">
                {route ? groups.length : '—'}
              </strong>
              <span className="text-xs font-medium text-[var(--fg-secondary)]">步</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            disabled={!route}
            onClick={handleCopy}
            aria-label="复制路线文本"
          >
            <span key={copied ? 'check' : 'copy'} className="anim-icon-pop inline-flex">
              {copied ? <Check size={15} /> : <Copy size={15} />}
            </span>
            <span>{copied ? '已复制' : '复制'}</span>
          </Button>
          <Button
            variant="primary"
            size="md"
            disabled={!route || groups.length === 0}
            onClick={() => setWalkOpen(true)}
          >
            <Navigation size={15} />
            <span>{route && groups.length === 0 ? '已到达' : '开始引导'}</span>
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
          {/* Internally scrollable step list — zero harsh row dividers */}
          {groups.length > 0 ? (
            <div className="min-h-0 flex-1 overflow-y-auto p-2.5 sm:p-3">
              <div className="space-y-0.5">
                {groups.map((step, idx) => (
                  <StepRow
                    key={`${idx}-${step.action}-${step.to.e}`}
                    step={step}
                    index={idx}
                    cut={routeRules.cut}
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

          {/* Pinned Borderless Tonal Arrival Strip */}
          <div className="mt-auto flex shrink-0 items-center gap-3.5 bg-[var(--bg-subtle)]/60 px-5 py-4 sm:px-6">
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
                {landingChart && <ChartBadge chart={landingChart} compact showRating />}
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
