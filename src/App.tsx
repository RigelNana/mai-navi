import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Disc3, RotateCcw, Route as RouteIcon } from 'lucide-react'
import { defaultTab, exists, oneOrder, source, tOf, type Goal, type Point, type Rules } from './model'
import { availableGoal, CN, profileKey, relocate } from './profiles'
import { fetchLiveAliases, readCachedAliases, type AliasState } from './lib/aliases'
import { cn } from './lib/utils'
import {
  buildCatalogApi,
  CatalogContext,
  DEFAULT_GOAL_CN,
  DEFAULT_GOAL_GLOBAL,
  DEFAULT_RULES,
  DEFAULT_START_SONG,
  loadCatalogBundle,
  planRoute,
  useCatalog,
  type RawCatalogBundle,
} from './lib/catalog'
import { useTheme } from './lib/theme'
import { Header } from './components/Header'
import { PlannerPanel } from './components/PlannerPanel'
import { RoutePanel } from './components/RoutePanel'
import { SongPickerModal } from './components/SongPickerModal'
import { SettingsModal } from './components/SettingsModal'
import { JacketOnlineContext } from './components/ui/jacket'
import { Toast, type ToastMessage } from './components/ui/toast'
import { Button } from './components/ui/button'

function usePersistedState<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem('mainavi.' + key)
      if (raw != null) return JSON.parse(raw) as T
      if (key === 'recent') {
        const legacy = localStorage.getItem('maigo1.recent')
        if (legacy != null) return JSON.parse(legacy) as T
      }
    } catch {}
    return fallback
  })

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem('mainavi.' + key, JSON.stringify(value))
      } catch {}
    }, 120)
    return () => window.clearTimeout(timer)
  }, [key, value])

  return [value, setValue] as const
}

function BootSkeleton() {
  return (
    <div className="min-h-[100dvh] bg-[var(--bg-canvas)]">
      <div className="h-14 bg-[var(--bg-surface)]" />
      <div className="mx-auto max-w-[1040px] px-4 py-6 sm:px-6 sm:py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(370px,420px)_minmax(0,1fr)]">
          <div className="h-[490px] animate-pulse rounded-2xl bg-[var(--bg-surface)]" />
          <div className="h-[490px] animate-pulse rounded-2xl bg-[var(--bg-surface)]" />
        </div>
      </div>
    </div>
  )
}

export function App() {
  const queryClient = useQueryClient()
  const [rules, setRules] = usePersistedState<Rules>('rules', DEFAULT_RULES)
  const [refreshingAliases, setRefreshingAliases] = useState(false)
  const { data: bundle, isError, refetch } = useQuery({
    queryKey: ['catalog-bundle'],
    queryFn: loadCatalogBundle,
    staleTime: Infinity,
    retry: 1,
  })

  const aliasesQuery = useQuery({
    queryKey: ['community-aliases'],
    queryFn: () => fetchLiveAliases(bundle!.allSongs, bundle!.cnIdByLocal, false),
    enabled: Boolean(bundle),
    initialData: () => readCachedAliases() ?? undefined,
    initialDataUpdatedAt: () => readCachedAliases()?.updatedAt ?? 0,
    staleTime: 24 * 60 * 60 * 1000,
    retry: 0,
  })

  const refreshAliases = useCallback(async () => {
    if (!bundle) return false
    setRefreshingAliases(true)
    try {
      const next = await fetchLiveAliases(bundle.allSongs, bundle.cnIdByLocal, true)
      queryClient.setQueryData(['community-aliases'], next)
      return next.sources.length > 0
    } finally {
      setRefreshingAliases(false)
    }
  }, [bundle, queryClient])

  const api = useMemo(() => {
    if (!bundle) return null
    return buildCatalogApi(bundle, rules, aliasesQuery.data?.aliases)
  }, [bundle, rules, aliasesQuery.data?.aliases])

  if (isError) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--bg-canvas)] p-6">
        <div className="w-full max-w-sm rounded-2xl bg-[var(--bg-surface)] p-6 text-center shadow-[var(--shadow-card)]">
          <p className="text-base font-semibold text-[var(--fg-primary)]">曲库加载失败</p>
          <p className="mt-1.5 text-xs text-[var(--fg-muted)]">
            请检查网络连接后重试。首次加载完成后支持离线使用。
          </p>
          <Button size="md" className="mt-4" onClick={() => refetch()}>
            <RotateCcw size={14} />
            重新加载
          </Button>
        </div>
      </div>
    )
  }

  if (!bundle || !api) return <BootSkeleton />

  return (
    <CatalogContext.Provider value={api}>
      <Workspace
        bundle={bundle}
        rules={rules}
        setRules={setRules}
        aliasState={aliasesQuery.data}
        isRefreshingAliases={refreshingAliases || aliasesQuery.isFetching}
        onRefreshAliases={refreshAliases}
      />
    </CatalogContext.Provider>
  )
}

function Workspace({
  bundle,
  rules,
  setRules,
  aliasState,
  isRefreshingAliases,
  onRefreshAliases,
}: {
  bundle: RawCatalogBundle
  rules: Rules
  setRules: (next: Rules) => void
  aliasState?: AliasState
  isRefreshingAliases: boolean
  onRefreshAliases: () => Promise<boolean>
}) {
  const api = useCatalog()
  const { catalog, songIdOf, chart, title, sanitizePoint, sanitizeGoal } = api
  const { mode: themeMode, toggle: toggleTheme } = useTheme()

  const [rawStart, setStart] = usePersistedState<Point>(
    'start',
    source(catalog, 0, 0, 7, DEFAULT_START_SONG),
  )
  const [rawGoal, setGoal] = usePersistedState<Goal>('goal', {
    i: rules.cut === CN ? DEFAULT_GOAL_CN : DEFAULT_GOAL_GLOBAL,
    d: -1,
    b: -1,
  })

  const start = useMemo(
    () => sanitizePoint(rawStart, rules.cut),
    [sanitizePoint, rawStart, rules.cut],
  )
  const goal = useMemo(
    () => sanitizeGoal(rawGoal, rules.cut),
    [sanitizeGoal, rawGoal, rules.cut],
  )

  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerMode, setPickerMode] = useState<'start' | 'goal'>('start')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [mobileView, setMobileView] = useState<'planner' | 'route'>('planner')
  const [mobileSwitched, setMobileSwitched] = useState(false)
  const switchMobileView = useCallback((next: 'planner' | 'route') => {
    setMobileView((prev) => {
      if (prev === next) return prev
      setMobileSwitched(true)
      return next
    })
  }, [])
  const [recent, setRecent] = usePersistedState<number[]>('recent', [])
  const [onlineJackets, setOnlineJackets] = usePersistedState<boolean>('jackets', true)
  const [routeFull, setRouteFull] = usePersistedState<boolean>('routeFull', false)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const openPicker = useCallback((mode: 'start' | 'goal') => {
    setPickerMode(mode)
    setPickerOpen(true)
  }, [])

  const pushToast = useCallback((text: string, onUndo?: () => void, undoLabel?: string) => {
    setToast({ id: Date.now(), text, onUndo, undoLabel })
  }, [])

  const { f, s, r } = start
  const startSongId = songIdOf(start)
  const startChart = chart(start)

  const recordRecent = useCallback(
    (songId: number) => {
      if (songId < 0) return
      setRecent((prev) => [songId, ...prev.filter((id) => id !== songId)].slice(0, 16))
    },
    [setRecent],
  )

  const clampLayerForSong = (songId: number, prefLayer: number) => {
    if (songId < 0) return prefLayer
    const chartAt = catalog.cs[catalog.views[prefLayer][songId]]
    if (!chartAt) return prefLayer
    // Cannot stay on Re:MASTER memory on a song/chart-type that only goes up to MASTER
    if ((prefLayer >> 1) === 4 && chartAt.d !== 4) {
      return chartAt.d * 2 + (prefLayer % 2)
    }
    return prefLayer
  }

  const updateMachine = (nextF: number, nextS: number, nextR: number) => {
    if (startSongId >= 0) {
      setStart(source(catalog, nextF, nextS, clampLayerForSong(startSongId, nextR), startSongId))
    } else {
      setStart({
        f: nextF,
        s: nextS,
        r: nextR,
        e:
          f === nextF
            ? start.e
            : ~defaultTab(catalog, nextF, oneOrder(catalog, nextF, nextS, nextR, rules.cut)),
      })
    }
  }

  const pickSong = (target: number, isStart: boolean) => {
    if (target >= 0) recordRecent(target)
    if (isStart) {
      setStart(source(catalog, f, s, clampLayerForSong(target, r), target))
    } else if (target >= 0) {
      setGoal({ i: target, d: -1, b: -1 })
    }
    setPickerOpen(false)
  }

  const swapEndpoints = () => {
    if (startSongId < 0) return
    const rawPref = (goal.d < 0 ? r >> 1 : goal.d) * 2 + (goal.b < 0 ? r % 2 : goal.b)
    setStart(source(catalog, f, s, clampLayerForSong(goal.i, rawPref), goal.i))
    setGoal({
      i: startSongId,
      d: goal.d < 0 || !startChart ? -1 : startChart.d,
      b: goal.b < 0 || !startChart ? -1 : startChart.b,
    })
  }

  const applyRules = (nextRules: Rules) => {
    if (profileKey(rules) !== profileKey(nextRules)) {
      const nextApi = buildCatalogApi(bundle, nextRules)
      const nextCat = nextApi.catalog
      const nextCut = nextRules.cut
      const notices: string[] = []

      const movedStart = relocate(catalog, nextCat, start, nextCut)
      const resolvedStart =
        movedStart ?? nextApi.sanitizePoint(source(nextCat, f, s, r, DEFAULT_START_SONG), nextCut)
      if (!movedStart) {
        notices.push(`原起点不在所选曲库，已切至《${nextApi.title(nextApi.songIdOf(resolvedStart))}》`)
      }
      setStart(resolvedStart)

      if (!exists(nextCat, goal.i, nextCut)) {
        const fallback = nextCut === CN ? DEFAULT_GOAL_CN : DEFAULT_GOAL_GLOBAL
        const resolvedGoal = nextApi.sanitizeGoal({ i: fallback, d: -1, b: -1 }, nextCut)
        setGoal(resolvedGoal)
        notices.push(`原目标不在所选曲库，已切至《${nextApi.title(resolvedGoal.i)}》`)
      } else if (!availableGoal(nextCat, nextCut, goal)) {
        const tryType = { ...goal, b: -1 }
        const tryDiff = { ...goal, d: -1 }
        const relaxed = availableGoal(nextCat, nextCut, tryType)
          ? tryType
          : availableGoal(nextCat, nextCut, tryDiff)
            ? tryDiff
            : { i: goal.i, d: -1, b: -1 }
        setGoal(relaxed)
        notices.push('目标谱面条件已自动放宽')
      }

      if (notices.length) pushToast(notices.join('；'))
    }
    setRules(nextRules)
  }

  const handleRegionChange = (nextCut: string) => {
    if (nextCut !== rules.cut) {
      applyRules({ ...rules, cut: nextCut, direction: 'auto' })
    }
  }

  const toggleVersionDirection = () => {
    applyRules({
      ...rules,
      direction: catalog.oldFirst ? 'new' : 'old',
    })
  }

  const currentProfileKey = profileKey(rules)
  const routeQuery = useQuery({
    queryKey: ['route', start, goal, rules],
    queryFn: async () => {
      const route = await planRoute(catalog, api.base, api.baseRaw, start, goal, rules)
      return { route, start, rules, profileKey: currentProfileKey }
    },
    // Only keep previous route on the same catalog profile — Lv chart indices differ across regions/masks.
    placeholderData: (prev) => (prev?.profileKey === currentProfileKey ? prev : undefined),
    staleTime: Infinity,
    retry: 0,
  })

  const routeData = routeQuery.data?.route

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (pickerOpen || settingsOpen || document.querySelector('[role="dialog"],[role="listbox"]')) {
        return
      }
      const targetEl = e.target as HTMLElement | null
      if (targetEl?.closest('input,textarea,[contenteditable]')) return

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        openPicker('goal')
        return
      }
      if (e.altKey || e.metaKey || e.ctrlKey) return

      const k = e.key.toLowerCase()
      if (k === 's') {
        e.preventDefault()
        openPicker('start')
      } else if (k === 't' || e.key === '/') {
        e.preventDefault()
        openPicker('goal')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pickerOpen, settingsOpen, openPicker])

  return (
    <JacketOnlineContext.Provider value={onlineJackets}>
      <div className="flex h-[100dvh] flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--fg-primary)]">
        <Header
          cut={rules.cut}
          onChangeRegion={handleRegionChange}
          themeMode={themeMode}
          onToggleTheme={toggleTheme}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main
          className={cn(
            'mx-auto flex min-h-0 w-full max-w-[1040px] flex-1 flex-col overflow-hidden px-3.5 sm:px-6 lg:py-7',
            mobileView === 'planner' ? 'py-3 sm:py-5' : 'py-3 sm:py-4',
          )}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-6 lg:grid lg:max-h-full lg:flex-none lg:grid-cols-[minmax(370px,420px)_minmax(0,1fr)] lg:grid-rows-[minmax(0,auto)]">
            <div
              className={cn(
                mobileView === 'route'
                  ? 'hidden lg:block'
                  : 'min-h-0 flex-1 overflow-y-auto overscroll-contain lg:overflow-visible',
                mobileView === 'planner' && mobileSwitched && 'anim-page-left lg:animate-none',
              )}
            >
              <PlannerPanel
                start={start}
                goal={goal}
                cut={rules.cut}
                onUpdateMachine={updateMachine}
                onToggleVersionDirection={toggleVersionDirection}
                onUpdateStartRandomTab={(tabIdx) => setStart({ ...start, e: ~tabIdx })}
                onUpdateGoal={setGoal}
                onSwap={swapEndpoints}
                onOpenPicker={openPicker}
              />
            </div>

            <div
              className={cn(
                'min-w-0 lg:relative lg:block lg:min-h-0',
                mobileView === 'planner' ? 'hidden' : 'flex min-h-0 flex-1 flex-col',
                mobileView === 'route' && mobileSwitched && 'anim-page-right lg:animate-none',
              )}
            >
              <RoutePanel
                className="min-h-0 flex-1 lg:absolute lg:inset-0"
                route={routeQuery.data?.route}
                routeStart={routeQuery.data?.start ?? start}
                routeRules={routeQuery.data?.rules ?? rules}
                showFull={routeFull}
                isFetching={routeQuery.isFetching}
                isError={routeQuery.isError}
                onRetry={() => routeQuery.refetch()}
                onArrive={(pt) => {
                  const prev = start
                  setStart(pt)
                  switchMobileView('planner')
                  pushToast(`已更新起点为《${title(songIdOf(pt))}》`, () => setStart(prev))
                }}
                onResetFilters={() => applyRules({ ...DEFAULT_RULES, cut: rules.cut })}
                onCopied={() => pushToast('路线已复制到剪贴板')}
              />
            </div>
          </div>
        </main>

        {/* Mobile bottom 2-tab bar with sliding icon indicator */}
        <nav
          aria-label="页面切换"
          className="shrink-0 border-t border-[var(--border-subtle)]/55 bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <div className="relative mx-auto grid h-14 max-w-[540px] grid-cols-2">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[6px] left-0 flex w-1/2 justify-center transition-transform duration-240 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
              style={{
                transform: `translate3d(${mobileView === 'route' ? '100%' : '0%'}, 0, 0)`,
              }}
            >
              <span className="h-7 w-16 rounded-full bg-[var(--bg-subtle)]" />
            </div>

            <button
              type="button"
              onClick={() => switchMobileView('planner')}
              aria-current={mobileView === 'planner' ? 'page' : undefined}
              className={cn(
                'relative z-10 flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors',
                mobileView === 'planner'
                  ? 'text-[var(--fg-primary)]'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg-secondary)]',
              )}
            >
              <span className="inline-flex h-7 items-center justify-center">
                <Disc3 size={16} strokeWidth={mobileView === 'planner' ? 2.1 : 1.8} />
              </span>
              <span className={cn(mobileView === 'planner' && 'font-semibold')}>选曲</span>
            </button>

            <button
              type="button"
              onClick={() => switchMobileView('route')}
              aria-current={mobileView === 'route' ? 'page' : undefined}
              className={cn(
                'relative z-10 flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors',
                mobileView === 'route'
                  ? 'text-[var(--fg-primary)]'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg-secondary)]',
              )}
            >
              <span className="inline-flex h-7 items-center justify-center gap-1">
                <RouteIcon size={16} strokeWidth={mobileView === 'route' ? 2.1 : 1.8} />
                {routeData && routeData.total > 0 && (
                  <span className="tnum text-[11px] leading-none font-semibold">
                    {routeData.total}键
                  </span>
                )}
              </span>
              <span className={cn(mobileView === 'route' && 'font-semibold')}>路线</span>
            </button>
          </div>
        </nav>

        <SongPickerModal
          open={pickerOpen}
          mode={pickerMode}
          cut={rules.cut}
          preferenceLayer={r}
          recent={recent}
          onClose={() => setPickerOpen(false)}
          onSelectSong={(sid) => pickSong(sid, pickerMode === 'start')}
          onSelectRandom={
            pickerMode === 'start' ? () => pickSong(~tOf(catalog, start), true) : undefined
          }
        />

        <SettingsModal
          open={settingsOpen}
          rules={rules}
          onlineJackets={onlineJackets}
          routeFull={routeFull}
          aliasState={aliasState}
          isRefreshingAliases={isRefreshingAliases}
          onRefreshAliases={async () => {
            const ok = await onRefreshAliases()
            pushToast(ok ? '社区别名已更新' : '暂时无法连接别名源，已保留现有缓存')
          }}
          onChangeRules={applyRules}
          onToggleOnlineJackets={setOnlineJackets}
          onToggleRouteFull={setRouteFull}
          onResetDefaults={() => {
            applyRules({ ...DEFAULT_RULES, cut: rules.cut })
            setOnlineJackets(true)
            setRouteFull(false)
            pushToast('已恢复默认设置')
          }}
          onClose={() => setSettingsOpen(false)}
        />

        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </div>
    </JacketOnlineContext.Provider>
  )
}
