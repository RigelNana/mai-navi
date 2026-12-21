import { createContext, useContext } from 'react'
import matrixUrl from '../matrix.json?url'
import cnUrl from '../cn.json?url'
import intlUrl from '../intl.json?url'
import idsUrl from '../ids.json?url'
import EngineWorker from '../engine.worker?worker'
import {
  type Catalog,
  type Chart,
  type Goal,
  type Point,
  type Route,
  type Rules,
  type Song,
  cid,
  diffs,
  exists,
  menuKeys,
  ops,
  source,
  tOf,
  types,
} from '../model'
import { buildProfile, CN, profileKey, type CNData, type IntlData } from '../profiles'
import type { AliasMap } from './aliases'
import { createSearchIndex, type SearchMatch, type SongSearchIndex } from './search'

export type RawCatalogBundle = {
  base: Catalog
  baseRaw: string
  cn: CNData
  intl: IntlData
  ids: string[]
  allSongs: Song[]
  cnIdByLocal: Map<number, number>
}

let bundlePromise: Promise<RawCatalogBundle> | null = null

export function loadCatalogBundle(): Promise<RawCatalogBundle> {
  if (!bundlePromise) {
    bundlePromise = Promise.all([
      fetch(matrixUrl).then((r) => {
        if (!r.ok) throw new Error('曲库数据加载失败')
        return r.text()
      }),
      fetch(cnUrl).then((r) => {
        if (!r.ok) throw new Error('国服数据加载失败')
        return r.json() as Promise<CNData>
      }),
      fetch(intlUrl).then((r) => {
        if (!r.ok) throw new Error('国际服数据加载失败')
        return r.json() as Promise<IntlData>
      }),
      fetch(idsUrl).then((r) => {
        if (!r.ok) throw new Error('曲绘索引加载失败')
        return r.json() as Promise<string[]>
      }),
    ])
      .then(([baseRaw, cn, intl, ids]) => {
        const base = JSON.parse(baseRaw) as Catalog
        const cnFull = buildProfile(base, cn, { cut: CN, burn: true }, intl)
        const cnIdByLocal = new Map<number, number>()
        cnFull.songs.forEach((song, id) => {
          if (song.cnId != null) cnIdByLocal.set(id, song.cnId)
        })
        return {
          base,
          baseRaw,
          cn,
          intl,
          ids,
          allSongs: cnFull.songs,
          cnIdByLocal,
        }
      })
      .catch((err) => {
        bundlePromise = null
        throw err
      })
  }
  return bundlePromise
}

// Default to CN 1.60 for public Chinese players
export const DEFAULT_RULES: Rules = {
  cut: CN,
  direction: 'auto',
  hideLocked: false,
  burn: false,
  menu: true,
  diff: true,
  type: true,
  rank: true,
  reset: true,
}

export const DEFAULT_START_SONG = 1104 // アイドル
export const DEFAULT_GOAL_CN = 1179 // 勇者
export const DEFAULT_GOAL_GLOBAL = 1379 // Usagi Flap

// Friendly Chinese display labels for Filtering & Sorting
export const FILTER_LABELS: Record<string, string> = {
  Genre: '流派',
  Title: '曲名首字',
  Lv: '等级',
  Version: '版本',
  All: '全部曲目',
}

export const SORT_LABELS: Record<string, string> = {
  'Song Title': '曲名序',
  Lv: '等级定数',
  Date: '收录日期',
  BPM: 'BPM',
}

export const OP_LABELS = [
  '向左翻曲',
  '向右翻曲',
  '上一分类',
  '下一分类',
  '降低难度',
  '提高难度',
  '切换谱型',
  '切换分类/排序',
] as const

// Worker bridge for shortest-path calculation
let engine: Worker | undefined
let lastProfile: string | undefined
let reqSeq = 0
const pendingJobs = new Map<number, { ok: (r: Route | null) => void; err: (e: Error) => void }>()

export function planRoute(
  catalog: Catalog,
  baseCatalog: Catalog,
  baseRaw: string,
  start: Point,
  goal: Goal,
  rules: Rules,
): Promise<Route | null> {
  return new Promise<Route | null>((ok, err) => {
    if (!engine) {
      engine = new EngineWorker()
      engine.onmessage = ({ data }) => {
        const job = pendingJobs.get(data.req)
        if (!job) return
        pendingJobs.delete(data.req)
        if (data.error) job.err(new Error(data.error))
        else job.ok(data.route)
      }
      engine.onerror = () => {
        for (const job of pendingJobs.values()) job.err(new Error('计算引擎异常，请重试'))
        pendingJobs.clear()
        engine?.terminate()
        engine = undefined
        lastProfile = undefined
      }
    }

    const req = ++reqSeq
    pendingJobs.set(req, { ok, err })
    const key = profileKey(rules)
    engine.postMessage({
      req,
      raw: key !== lastProfile ? (catalog === baseCatalog ? baseRaw : JSON.stringify(catalog)) : null,
      start,
      goal,
      rules,
    })
    lastProfile = key
  })
}

export type RouteStepGroup = {
  action: number
  from: Point
  to: Point
  cost: number
  keys: string[]
  trail: Point[]
}

export function buildCatalogApi(
  bundle: RawCatalogBundle,
  rules: Rules,
  aliases: AliasMap = {},
) {
  const catalog = buildProfile(bundle.base, bundle.cn, rules, bundle.intl)
  const { songs, cs, T, F, S, views } = catalog
  // Pre-index charts per song once for O(1) lookup in UI controls
  const chartsBySong: Chart[][] = Array.from({ length: songs.length }, () => [])
  for (const c of cs) {
    chartsBySong[c.i]?.push(c)
  }
  // Build full search index lazily on first search so region/direction flips stay instant on mobile
  let searchIndex: SongSearchIndex | null = null
  const getSearchIndex = () => (searchIndex ??= createSearchIndex(catalog, aliases))

  const title = (songId: number) =>
    songId < 0 ? 'RANDOM' : songs[songId]?.name.trim() || '（全角空格）'

  const chart = (point: Point): Chart | undefined => {
    const idx = cid(catalog, point)
    return idx >= 0 ? cs[idx] : undefined
  }

  const songIdOf = (point: Point) => chart(point)?.i ?? -1
  const tabName = (point: Point) => {
    const raw = T[point.f]?.[tOf(catalog, point)] ?? ''
    return point.f === 2 && raw ? `Lv.${raw}` : raw
  }

  const modeLabel = (point: Point) => {
    const f = FILTER_LABELS[F[point.f]] ?? F[point.f]
    const s = SORT_LABELS[S[point.s]] ?? S[point.s]
    return `${f} · ${s}`
  }

  const chartLabel = (c: Chart) => `${types[c.b]} ${diffs[c.d]} ${T[2][c.l]}`

  const describePoint = (point: Point) => {
    const c = chart(point)
    return c ? `${title(c.i)} · ${chartLabel(c)}` : `${tabName(point)} · RANDOM`
  }

  const formatDate = (dateStr: string) =>
    dateStr.length >= 8 ? `${dateStr.slice(0, 4)}.${dateStr.slice(4, 6)}.${dateStr.slice(6, 8)}` : dateStr

  const isActive = (songId: number, cut: string) => songId >= 0 && exists(catalog, songId, cut)

  const jacketUrls = (songId: number): string[] => {
    if (songId < 0) return []
    const urls: string[] = []
    const cnId = songs[songId]?.cnId
    if (cnId != null) {
      urls.push(`https://assets2.lxns.net/maimai/jacket/${cnId}.png`)
    }
    const file = bundle.ids[songId]
    if (file) {
      urls.push(`https://cdn.jsdelivr.net/gh/zvuc/otoge-db@main/maimai/jacket/${file}`)
      urls.push(`https://raw.githubusercontent.com/zvuc/otoge-db/main/maimai/jacket/${file}`)
    }
    return urls
  }

  const search = (query: string, cut: string): SearchMatch[] =>
    getSearchIndex().search(query, (id) => isActive(id, cut))

  const translateMenuKey = (rawKey: string): string => {
    switch (rawKey) {
      case 'Filtering 左':
        return '分类左'
      case 'Filtering 右':
        return '分类右'
      case 'Sorting 左':
        return '排序左'
      case 'Sorting 右':
        return '排序右'
      case '向右换栏':
        return '切到排序栏'
      default:
        return rawKey
    }
  }

  function groupRoute(start: Point, route: Route, activeRules: Rules): RouteStepGroup[] {
    const groups: RouteStepGroup[] = []
    let prev = start
    for (const step of route.steps) {
      const last = groups[groups.length - 1]
      const keys =
        step.a === 7
          ? menuKeys(prev, step.p, activeRules.rank).map(translateMenuKey)
          : [OP_LABELS[step.a] ?? ops[step.a]]
      if (last && step.a === last.action && step.a < 6) {
        last.to = step.p
        last.trail.push(step.p)
        last.cost += step.cost
        last.keys.push(...keys)
      } else {
        groups.push({
          action: step.a,
          from: prev,
          to: step.p,
          cost: step.cost,
          keys,
          trail: [step.p],
        })
      }
      prev = step.p
    }
    return groups
  }

  const sanitizePoint = (candidate: Point | null | undefined, cut: string): Point => {
    if (candidate && candidate.f >= 0 && candidate.f < 5 && candidate.s >= 0 && candidate.s < 4 && candidate.r >= 0 && candidate.r < 10) {
      if (candidate.e < 0) {
        const tabIdx = ~candidate.e
        if (tabIdx >= 0 && tabIdx < T[candidate.f].length) return candidate
      } else if (candidate.f === 2) {
        const c = cs[candidate.e]
        if (c && isActive(c.i, cut)) return candidate
      } else if (isActive(candidate.e, cut)) {
        const viewIdx = views[candidate.r]?.[candidate.e] ?? -1
        const viewChart = viewIdx >= 0 ? cs[viewIdx] : undefined
        const safeR =
          (candidate.r >> 1) === 4 && viewChart && viewChart.d !== 4
            ? viewChart.d * 2 + (candidate.r % 2)
            : candidate.r
        return source(catalog, candidate.f, candidate.s, safeR, candidate.e)
      }
    }
    const fallbackSong = isActive(DEFAULT_START_SONG, cut)
      ? DEFAULT_START_SONG
      : songs.findIndex((_, i) => isActive(i, cut))
    return source(catalog, 0, 0, 7, Math.max(0, fallbackSong))
  }

  const sanitizeGoal = (candidate: Goal | null | undefined, cut: string): Goal => {
    if (candidate && isActive(candidate.i, cut)) {
      const valid = cs.some(
        (c) =>
          c.i === candidate.i &&
          (candidate.d < 0 || c.d === candidate.d) &&
          (candidate.b < 0 || c.b === candidate.b),
      )
      if (valid) return candidate
      return { i: candidate.i, d: -1, b: -1 }
    }
    const preferred = cut === CN ? DEFAULT_GOAL_CN : DEFAULT_GOAL_GLOBAL
    const fallback = isActive(preferred, cut) ? preferred : songs.findIndex((_, i) => isActive(i, cut))
    return { i: Math.max(0, fallback), d: -1, b: -1 }
  }

  return {
    base: bundle.base,
    baseRaw: bundle.baseRaw,
    catalog,
    songs,
    cs,
    T,
    F,
    S,
    views,
    chartsBySong,
    title,
    chart,
    songIdOf,
    tabName,
    modeLabel,
    chartLabel,
    describePoint,
    formatDate,
    isActive,
    jacketUrls,
    search,
    groupRoute,
    sanitizePoint,
    sanitizeGoal,
  }
}

export type CatalogApi = ReturnType<typeof buildCatalogApi>

export const CatalogContext = createContext<CatalogApi | null>(null)

export function useCatalog(): CatalogApi {
  const ctx = useContext(CatalogContext)
  if (!ctx) throw new Error('CatalogContext missing')
  return ctx
}
