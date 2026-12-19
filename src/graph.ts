import {
  exists,
  defaultTab,
  oneOrder,
  choice,
  menu,
  type Point,
  type Catalog,
  type Rules,
  type Goal,
  type Route,
  type Step,
} from './model.ts'
// Each mode has ten preference layers. Ordinary tokens are contiguous IDs,
// RANDOM tokens are ~tab and occupy the last slots of the layer.
class Ring {
  readonly move: Int32Array[]
  readonly first: number
  constructor(groups: number[][], n: number, first: number) {
    this.move = Array.from({ length: 4 }, () => new Int32Array(n + groups.length))
    const ids = groups.map((_, i) => i).filter((i) => groups[i].length)
    this.first = first
    ids.forEach((t, k) => {
      const prev = ids[(k + ids.length - 1) % ids.length],
        next = ids[(k + 1) % ids.length]
      const row = groups[t]
      for (let j = 0; j <= row.length; j++) {
        const e = j === row.length ? n + t : row[j]
        this.move[0][e] = j === 0 ? n + prev : row[j - 1]
        this.move[1][e] = j === row.length ? groups[next][0] : j === row.length - 1 ? n + t : row[j + 1]
        this.move[2][e] = n + prev
        this.move[3][e] = groups[next][0]
      }
    })
  }
}
type Layer = {
  f: number
  s: number
  r: number
  n: number
  offset: number
  ring: Ring
  links: number[][]
}
const key = (i: number, d: number, b: number) => i * 18 + (d + 1) * 3 + b + 1
export class Graph {
  layers: Layer[] = []
  index: Int32Array
  span = 0
  lvR: number[][] = []
  readonly m: Catalog
  readonly cut: string
  constructor(m: Catalog, cut: string) {
    this.m = m
    this.cut = cut
    const rings = new Map<number, Ring>()
    for (let f = 0; f < 5; f++)
      for (let s = 0; s < 4; s++)
        for (let r = 0; r < 10; r++) {
          const n = f === 2 ? m.cs.length : m.songs.length,
            k = f * 40 + s * 10 + choice(f, s, r)
          if (!rings.has(k)) {
            const groups = oneOrder(m, f, s, r, cut)
            rings.set(k, new Ring(groups, n, defaultTab(m, f, groups)))
          }
          this.layers.push({ f, s, r, n, offset: this.span, ring: rings.get(k)!, links: [] })
          this.span += n + m.T[f].length
        }
    this.index = new Int32Array(this.span)
    for (const [j, l] of this.layers.entries())
      this.index.fill(j, l.offset, l.offset + l.n + m.T[l.f].length)
    this.lvR = [0, 1].map((b) =>
      m.cs.map((c) => 2 * c.d + (m.views[0][c.i] !== m.views[1][c.i] ? c.b : b)),
    )
  }
  encode(p: Point) {
    const l = this.layers[p.f * 40 + p.s * 10 + p.r]
    return l.offset + (p.e >= 0 ? p.e : l.n + ~p.e)
  }
  decode(v: number): Point {
    const { f, s, r, offset, n } = this.layers[this.index[v]]
    const e = v - offset
    return { f, s, r, e: e < n ? e : ~(e - n) }
  }
  // Dial's algorithm, positive menu macros with maximum cost 11.
  tree(start: Point, rules: Rules) {
    const { m, span, layers, index } = this
    if (
      start.e < 0
        ? !oneOrder(m, start.f, start.s, start.r, this.cut)[~start.e]?.length
        : !exists(m, start.f === 2 ? m.cs[start.e]?.i : start.e, this.cut)
    )
      throw new RangeError('当前曲库中没有该起点')
    const dist = new Int32Array(span).fill(0x3fffffff),
      parent = new Int32Array(span).fill(-1)
    const action = new Int8Array(span),
      first = new Int8Array(span).fill(-1)
    const best = new Int32Array(m.songs.length * 18).fill(-1)
    const root = this.encode(start)
    for (const l of layers) {
      l.links = []
      if (!rules.menu) continue
      for (let j = 0; j < 20; j++) {
        const g = j >> 2,
          t = j % 4
        if (l.f === g && l.s === t) continue
        const c = menu(l.f, l.s, g, t, rules.rank).cost
        const nr = (l.f === 2) !== (g === 2) && rules.reset ? 6 + (l.r % 2) : l.r
        const target = layers[10 * j + nr],
          random = layers[10 * j + l.r]
        l.links.push([
          c,
          target.offset,
          g === 2 ? (l.f === 2 ? -2 : nr) : -1,
          random.offset + random.n,
          g === l.f ? -1 : random.ring.first,
        ])
      }
    }
    const queues: number[][] = Array.from({ length: 12 }, () => [])
    let count = 1,
      at = 0,
      v = root
    queues[0].push(v)
    dist[v] = 0
    function relax(w: number, a: number, c = 1) {
      const nd = at + c
      if (dist[w] <= nd) return
      dist[w] = nd
      parent[w] = v
      action[w] = a
      first[w] = v === root ? a : first[v]
      queues[nd % 12].push(w)
      count++
    }
    while (count) {
      const q = queues[at % 12]
      if (!q.length) {
        at++
        continue
      }
      v = q.pop()!
      count--
      if (dist[v] !== at) continue
      const li = index[v],
        l = layers[li],
        { f, r, n, offset, ring } = l,
        e = v - offset,
        random = e >= n
      const b = r % 2,
        h = r >> 1,
        base = li - r
      const k = random ? -1 : f === 2 ? e : m.views[r][e]
      const i = random ? -1 : m.cs[k].i
      if (!random) {
        const c = m.cs[k]
        let u = key(i, -1, -1)
        if (best[u] < 0) best[u] = v
        u = key(i, c.d, -1)
        if (best[u] < 0) best[u] = v
        u = key(i, -1, c.b)
        if (best[u] < 0) best[u] = v
        u = key(i, c.d, c.b)
        if (best[u] < 0) best[u] = v
      }
      for (let a = 0; a < (f === 4 ? 2 : 4); a++) {
        const z = ring.move[a][e]
        const layer = f === 2 && z < n ? layers[base + this.lvR[b][z]].offset : offset
        relax(layer + z, a)
      }
      if (!random) {
        if (rules.diff)
          for (const dh of [-1, 1]) {
            const d = m.cs[k].d + dh
            if (d < 0 || d > 4) continue
            const nr = d * 2 + b
            const targetChart = m.views[nr][i]
            if (targetChart < 0 || m.cs[targetChart].d !== d) continue
            const z = f === 2 ? targetChart : i
            relax(layers[base + nr].offset + z, dh < 0 ? 4 : 5)
          }
        if (rules.type && m.views[0][i] !== m.views[1][i]) {
          const nr = r ^ 1,
            z = f === 2 ? m.views[nr][i] : i
          if (f !== 2 || m.cs[z].d === h) relax(layers[base + nr].offset + z, 6)
        }
      }
      for (let j = 0; j < l.links.length; j++) {
        const arc = l.links[j],
          z = arc[2]
        const w = random
          ? arc[3] + (arc[4] < 0 ? e - n : arc[4])
          : arc[1] + (z === -2 ? e : z === -1 ? i : m.views[z][i])
        relax(w, 7, arc[0])
      }
    }
    const locate = ({ i, d, b }: Goal) => best[key(i, d, b)] ?? -1
    return {
      lookup: (g: Goal) => {
        const u = locate(g)
        return u < 0 ? null : { total: dist[u], first: first[u] }
      },
      route: (g: Goal): Route | null => {
        const u = locate(g)
        if (u < 0) return null
        const steps: Step[] = []
        for (let w = u; w !== root; w = parent[w])
          steps.push({ a: action[w], p: this.decode(w), cost: dist[w] - dist[parent[w]] })
        return { steps: steps.reverse(), total: dist[u], first: first[u] }
      },
    }
  }
}
