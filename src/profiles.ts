import {
  type Catalog,
  type Song,
  type Chart,
  type Profile,
  type Point,
  type Goal,
  choice,
  cuts,
  editions,
  defaultTab,
  oneOrder,
  cid,
  exists,
  source,
} from './model.ts'
import { compare, sortKeyOf } from './order.ts'
export const CN = 'cn160'
export const INTL = 'intl'
export const ranges = [...cuts, INTL, CN]
export const names = [...editions, '国际服 · INTL', '国服 2027 · CN1.60']
export type IntlData = {
  updatedAt: string
  charts: number[]
  ds?: Record<number, number>
}
export type CNData = {
  versions: string[]
  genres: string[]
  rows: {
    i: number
    song: Song
    date: string
    optional?: boolean
    charts: (Chart & { locked: boolean })[]
  }[]
}
export const oldFirst = (p: Profile) => p.direction === 'old' || (p.direction !== 'new' && p.cut === CN)
export const profileKey = (p: Profile) =>
  [p.cut, oldFirst(p), p.cut === CN && !!p.hideLocked, p.cut === CN && !!p.burn].join('|')

// The original array indexes are stable across editions, including hidden favorites.
// A hidden song never contributes a chart, tab member or traversable vertex.
function localize(base: Catalog, cn: CNData, p: Profile): Catalog {
  const T = [cn.genres, base.T[1], base.T[2], cn.versions, base.T[4]]
  const songs = base.songs.slice(),
    published = base.published.slice(),
    cs: Chart[] = []
  for (const row of cn.rows) {
    songs[row.i] = row.song
    published[row.i] = row.date
    if (row.optional && !p.burn) continue
    for (const c of row.charts) if (!c.locked || !p.hideLocked) cs.push(c)
  }
  const bySong: number[][][] = songs.map(() => [[], []])
  cs.forEach((c, k) => (bySong[c.i][c.b][c.d] = k))
  const views = Array.from({ length: 10 }, (_, r) =>
    bySong.map((pair) => {
      const a = pair[r % 2].length ? pair[r % 2] : pair[1 - (r % 2)]
      return a[r >> 1] ?? a[3] ?? -1
    }),
  )
  const visible = views[0].map((k) => k >= 0)
  const keys = base.S.map((_, s) => cs.map((_, k) => sortKeyOf(songs, cs, k, s)))
  const O = T.map((names, f) =>
    base.S.map((_, s) => {
      const result: Record<number, number[][]> = {}
      for (let r = 0; r < 10; r++) {
        if (choice(f, s, r) !== r) continue
        const groups: number[][] = names.map(() => [])
        for (const k of f === 2 ? cs.keys() : views[r]) {
          if (k < 0) continue
          const c = cs[k],
            a = songs[c.i]
          groups[[a.g, a.k, c.l, a.v, 0][f]].push(k)
        }
        result[r] = groups.map((row) => {
          row.sort((a, b) => compare(keys[s][a], keys[s][b]))
          return f === 2 ? row : row.map((k) => cs[k].i)
        })
      }
      return result
    }),
  )
  // EX adjacency observations do not certify CN adjacency.
  return { ...base, visible, oldFirst: true, T, O, cs, songs, published, views, seg: [], unplaced: {} }
}

function reverseTabs(m: Catalog): Catalog {
  const flip = (t: number) => m.T[3].length - 1 - t
  const remap = <A extends { f: number; t: number }>(a: A) => (a.f === 3 ? { ...a, t: flip(a.t) } : a)
  const O = m.O.slice(),
    T = m.T.slice()
  T[3] = T[3].slice().reverse()
  O[3] = O[3].map((layers) =>
    Object.fromEntries(Object.entries(layers).map(([r, tabs]) => [r, tabs.slice().reverse()])),
  )
  const songs = m.songs.map((a, i) => (m.visible && !m.visible[i] ? a : { ...a, v: flip(a.v) }))
  const unplaced = Object.fromEntries(
    Object.entries(m.unplaced).map(([name, row]) => {
      const parts = name.split(',').map(Number)
      if (parts[0] === 3) parts[3] = flip(parts[3])
      return [parts.join(','), row]
    }),
  )
  return {
    ...m,
    O,
    T,
    songs,
    oldFirst: !m.oldFirst,
    unplaced,
    seg: m.seg.map(remap),
    speed12: remap(m.speed12),
    speed16: remap(m.speed16),
    level14: remap(m.level14),
    boundary: remap(m.boundary),
    date11: remap(m.date11),
  }
}
function localizeIntl(base: Catalog, intl: IntlData): Catalog {
  const cs: Chart[] = []
  for (const k of intl.charts) {
    const c = base.cs[k]
    if (!c) continue
    const dsVal = intl.ds?.[k]
    cs.push(dsVal != null && c.ds == null ? { ...c, ds: dsVal } : c)
  }
  const bySong: number[][][] = base.songs.map(() => [[], []])
  cs.forEach((c, k) => (bySong[c.i][c.b][c.d] = k))
  const views = Array.from({ length: 10 }, (_, r) =>
    bySong.map((pair) => {
      const a = pair[r % 2].length ? pair[r % 2] : pair[1 - (r % 2)]
      return a[r >> 1] ?? a[3] ?? -1
    }),
  )
  const visible = views[0].map((k) => k >= 0)
  const keys = base.S.map((_, s) => cs.map((_, k) => sortKeyOf(base.songs, cs, k, s)))
  const O = base.T.map((names, f) =>
    base.S.map((_, s) => {
      const result: Record<number, number[][]> = {}
      for (let r = 0; r < 10; r++) {
        if (choice(f, s, r) !== r) continue
        const groups: number[][] = names.map(() => [])
        for (const k of f === 2 ? cs.keys() : views[r]) {
          if (k < 0) continue
          const c = cs[k],
            a = base.songs[c.i]
          groups[[a.g, a.k, c.l, a.v, 0][f]].push(k)
        }
        result[r] = groups.map((row) => {
          row.sort((a, b) => compare(keys[s][a], keys[s][b]))
          return f === 2 ? row : row.map((k) => cs[k].i)
        })
      }
      return result
    }),
  )
  return { ...base, visible, oldFirst: false, O, cs, views, seg: [], unplaced: {} }
}

export function buildProfile(base: Catalog, cn: CNData, p: Profile, intl?: IntlData) {
  const m = p.cut === CN ? localize(base, cn, p) : p.cut === INTL && intl ? localizeIntl(base, intl) : base
  return !!m.oldFirst === oldFirst(p) ? m : reverseTabs(m)
}

// Lv tokens are offsets into the current chart array. Never reuse those offsets after a mask change.
export function relocate(before: Catalog, after: Catalog, p: Point, cut: string): Point | null {
  const { f, s, r } = p
  if (p.e < 0) {
    const groups = oneOrder(after, f, s, r, cut)
    const t = after.T[f].indexOf(before.T[f][~p.e])
    return { ...p, e: ~(groups[t]?.length ? t : defaultTab(after, f, groups)) }
  }
  const i = before.cs[cid(before, p)].i
  return exists(after, i, cut) ? source(after, f, s, r, i) : null
}
export const availableGoal = (m: Catalog, cut: string, g: Goal) =>
  exists(m, g.i, cut) &&
  m.cs.some((c) => c.i === g.i && (g.b < 0 || c.b === g.b) && (g.d < 0 || c.d === g.d))

// Compare like-for-like difficulties. A null value is missing evidence, never zero.
export function ratingDifferences(base: Catalog, m: Catalog) {
  const key = (c: Chart) => c.i * 10 + c.d * 2 + c.b
  const before = new Map(base.cs.map((c) => [key(c), c]))
  return m.cs.flatMap((now) => {
    const prev = before.get(key(now))
    return prev && (now.l !== prev.l || now.ds !== prev.ds) ? [{ prev, now }] : []
  })
}
