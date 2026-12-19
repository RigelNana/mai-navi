export type Chart = {
  i: number
  b: number
  d: number
  l: number
  ds: number | null
  date: string
  est: boolean
  id: number
}
export type Song = {
  cnId?: number
  name: string
  kana: string
  artist: string
  bpm: number
  sk: number
  pos: number
  g: number
  k: number
  v: number
  extra: string
}
type Trace = {
  fresh?: boolean
  f: number
  s: number
  t: number
  seq: number[]
  r: number[]
  tag: string
}
type Tail = Omit<Trace, 'r' | 'tag'>
export interface Catalog {
  visible?: boolean[]
  oldFirst?: boolean
  songs: Song[]
  cs: Chart[]
  T: string[][]
  F: string[]
  S: string[]
  O: Record<number, number[][]>[][]
  views: number[][]
  published: string[]
  seg: Trace[]
  speed12: Trace
  level14: Trace
  speed16: Trace
  boundary: Tail
  date11: Tail
  unplaced: Record<string, number[]>
}
export type Point = { f: number; s: number; r: number; e: number }
export type Goal = { i: number; d: number; b: number }
export type Profile = {
  cut: string
  direction?: 'auto' | 'old' | 'new'
  hideLocked?: boolean
  burn?: boolean
}
export type Rules = Profile & {
  menu: boolean
  rank: boolean
  diff: boolean
  type: boolean
  reset: boolean
}
export type Step = { a: number; p: Point; cost: number }
export type Route = { steps: Step[]; total: number; first: number }
export const diffs = ['BASIC', 'ADVANCED', 'EXPERT', 'MASTER', 'Re:MASTER']
export const types = ['STD', 'DX']
export const ops = ['乐曲左', '乐曲右', '分类左', '分类右', '难度减', '难度加', '切换谱型', '更改菜单']
export const cuts = ['20260723', '20260731', '20260807', '']
export const editions = ['1.65 EX · 07.23', '1.65 EX · 07.31', '1.65 EX · 08.07', '完整曲库']
export const choice = (f: number, s: number, r: number) =>
  f === 2 || s === 0 || s === 3 ? 0 : s === 1 ? r : r % 2
export function menu(f: number, s: number, g: number, t: number, rank: boolean) {
  const h = (x: number) => (x === 4 && rank ? 5 : x)
  const df = h(g) - h(f),
    ds = t - s
  return { df, ds, cost: df || ds ? 2 + Math.abs(df) + (ds ? 1 + Math.abs(ds) : 0) : 0 }
}
export function menuKeys(p: Point, q: Point, rank: boolean) {
  const { df, ds } = menu(p.f, p.s, q.f, q.s, rank)
  return [
    '打开菜单',
    ...Array(Math.abs(df)).fill(df < 0 ? 'Filtering 左' : 'Filtering 右'),
    ...(ds ? ['向右换栏'] : []),
    ...Array(Math.abs(ds)).fill(ds < 0 ? 'Sorting 左' : 'Sorting 右'),
    '确认',
  ] as string[]
}
export const cid = (m: Catalog, p: Point) => (p.e < 0 ? -1 : p.f === 2 ? p.e : m.views[p.r][p.e])
export const tOf = (m: Catalog, p: Point) =>
  p.e < 0
    ? ~p.e
    : p.f === 2
      ? m.cs[p.e].l
      : [m.songs[p.e].g, m.songs[p.e].k, -1, m.songs[p.e].v, 0][p.f]
export const exists = (m: Catalog, i: number, cut: string) =>
  m.visible ? !!m.visible[i] : !!m.songs[i] && (!cut || m.published[i] <= cut)
export const oneOrder = (m: Catalog, f: number, s: number, r: number, cut: string) => {
  const base = m.O[f][s][choice(f, s, r)]
  return !cut || m.visible
    ? base
    : base.map((tab) => tab.filter((e) => exists(m, f === 2 ? m.cs[e].i : e, cut)))
}
export function withToken(m: Catalog, p: Point, e: number): Point {
  if (p.f !== 2 || e < 0) return { ...p, e }
  const { i, d, b } = m.cs[e]
  return { ...p, e, r: 2 * d + (m.views[0][i] !== m.views[1][i] ? b : p.r % 2) }
}
export function source(m: Catalog, f: number, s: number, r: number, i: number): Point {
  return withToken(m, { f, s, r, e: i }, i < 0 ? i : f === 2 ? m.views[r][i] : i)
}
export function observed(m: Catalog, p: Point, list: number[]) {
  const { f, s, r } = p,
    t = tOf(m, p)
  const at = new Set<number>()
  if (m.visible) return at
  for (const v of [...m.seg, m.speed12, m.speed16, m.level14]) {
    if (f !== v.f || s !== v.s || t !== v.t || !v.r.includes(r)) continue
    const j = list.indexOf(v.seq[0])
    if (!m.seg.includes(v) && (j < 0 || !v.seq.every((e, k) => e === list[j + k]))) continue
    for (let k = 0; k < v.seq.length - 1; k++) {
      const a = list.indexOf(v.seq[k])
      if (a >= 0 && list[a + 1] === v.seq[k + 1]) at.add(a)
    }
  }
  for (const v of [m.boundary, m.date11]) {
    if (f === v.f && s === v.s && t === v.t && v.seq.every((e, k) => list.at(k - v.seq.length) === e))
      v.seq.forEach((_, j) => at.add(list.length - v.seq.length + j))
  }
  return at
}

export function defaultTab(m: Catalog, f: number, groups: number[][]) {
  if (f === 3 && m.oldFirst) {
    for (let t = groups.length - 1; t >= 0; t--) if (groups[t].length) return t
  }
  return groups.findIndex((a) => a.length > 0)
}
