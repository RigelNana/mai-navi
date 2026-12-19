import assert from 'node:assert/strict'
import { Graph } from '../src/graph.ts'
import { oneOrder, menuKeys, source, observed, cid, cuts, tOf } from '../src/model.ts'
import { type Point, type Rules, type Catalog } from '../src/model.ts'
import { read, matrixFile } from '../scripts/data.ts'
const m = read<Catalog>(matrixFile)
type State = Point & { menu?: [number, number, number] }
const { cs, songs, views, T, published } = m
const rules = { cut: cuts[0], diff: true, type: true, menu: true, rank: true, reset: true }
function testOrder(cut: string) {
  const all = published.map((date, i) => (!cut || date <= cut ? i : -1)).filter((i) => i >= 0)
  const charts = cs.map((c, i) => (!cut || published[c.i] <= cut ? i : -1)).filter((i) => i >= 0)
  const graph = new Graph(m, cut)
  let entries = 0,
    groups = 0
  for (const l of graph.layers) {
    const { f, s, r, n, ring } = l,
      rows = oneOrder(m, f, s, r, cut)
    const tokens = rows.flat()
    assert.deepEqual(
      tokens.slice().sort((a, b) => a - b),
      f === 2 ? charts : all,
    )
    entries += tokens.length
    const tags = rows.map((a, j) => (a.length ? j : -1)).filter((j) => j >= 0)
    groups += tags.length
    for (const [x, t] of tags.entries()) {
      const row = rows[t],
        prev = tags.at(x - 1)!,
        next = tags[(x + 1) % tags.length]
      for (let j = 0; j <= row.length; j++) {
        const e = row[j] ?? n + t
        if (e < n) assert.equal(tOf(m, { f, s, r, e }), t)
        assert.equal(ring.move[0][e], row[j - 1] ?? n + prev)
        assert.equal(ring.move[1][e], j === row.length ? rows[next][0] : (row[j + 1] ?? n + t))
        assert.equal(ring.move[2][e], n + prev)
        assert.equal(ring.move[3][e], rows[next][0])
      }
    }
  }
  console.log(cut || 'Full', {
    songs: all.length,
    charts: charts.length,
    permutations: 200,
    entries,
    groups,
  })
}
for (const cut of cuts) testOrder(cut)
const tabs = Array.from({ length: 5 }, (_, f) =>
  m.S.map((_, s) => Array.from({ length: 10 }, (_, r) => oneOrder(m, f, s, r, rules.cut))),
)
function state(f: number, s: number, r: number, e: number): State {
  if (f === 2 && e >= 0) {
    const c = cs[e],
      d = 2 * c.d
    r = d + (views[0][c.i] !== views[1][c.i] ? c.b : r % 2)
  }
  return { f, s, r, e }
}
// Independent unit-cost state machine. The menu is represented by individual
// key presses, including transient Rank positions between Version and All.
function expand(p: State, rules: Rules) {
  const { f, s, r, e } = p
  const c = cs[cid(m, p)],
    i = c?.i
  const out: State[] = []
  const axes = rules.rank ? [0, 1, 2, 3, -1, 4] : [0, 1, 2, 3, 4]
  if (p.menu) {
    let [x, y, k] = p.menu
    const g = axes[x],
      changes = g !== f
    const emit = (...menu: [number, number, number]) => out.push({ ...p, menu })
    if (k) {
      if (y > 0) emit(x, y - 1, k)
      if (y < 3) emit(x, y + 1, k)
    } else {
      if (x > 0) emit(x - 1, y, k)
      if (x < axes.length - 1) emit(x + 1, y, k)
    }
    emit(x, y, 1 - k)
    if (g >= 0) {
      let w = r
      if (c && rules.reset && (g === 2) !== (f === 2)) w = 6 + (r % 2)
      const z = c
        ? g === 2
          ? f === 2
            ? e
            : views[w][i]
          : i
        : changes
          ? ~tabs[g][y][r].findIndex((a) => a.length)
          : e
      out.push(state(g, y, w, z))
    }
    return out
  }
  if (rules.menu) out.push({ ...p, menu: [axes.indexOf(f), s, 0] })
  const rows = tabs[f][s][r],
    t = tOf(m, p),
    row = rows[t],
    pos = e < 0 ? row.length : row.indexOf(e)
  let left = t,
    right = t
  do {
    left = (left + rows.length - 1) % rows.length
  } while (!rows[left].length)
  do {
    right = (right + 1) % rows.length
  } while (!rows[right].length)
  const emit = (z: number) => out.push(state(f, s, r, z))
  emit(pos ? row[pos - 1] : ~left)
  emit(e < 0 ? rows[right][0] : (row[pos + 1] ?? ~t))
  if (f !== 4) {
    emit(~left)
    emit(rows[right][0])
  }
  if (c) {
    if (rules.diff)
      for (const dh of [-1, 1]) {
        const targetDiff = c.d + dh
        if (targetDiff < 0 || targetDiff > 4) continue
        const nr = targetDiff * 2 + (r % 2)
        if (f !== 2) {
          const targetChart = views[nr][i]
          if (targetChart >= 0 && cs[targetChart].d === targetDiff) out.push(state(f, s, nr, e))
        } else {
          const chart = cs.findIndex((z) => z.i === i && z.b === c.b && z.d === targetDiff)
          if (chart >= 0) out.push(state(f, s, nr, chart))
        }
      }
    if (rules.type && views[0][i] !== views[1][i]) {
      if (f !== 2) out.push(state(f, s, r ^ 1, i))
      else {
        const chart = cs.findIndex((z) => z.i === i && z.b !== c.b && z.d === c.d)
        if (chart >= 0) out.push(state(f, s, r ^ 1, chart))
      }
    }
  }
  return out
}
const enc = (p: State) => [p.f, p.s, p.r, p.e, p.menu].join('/')
function bfs(p: State, rules: Rules, max: number) {
  const unique = new Set([enc(p)]),
    cost = new Map<string, number>()
  let frontier = [p]
  for (let d = 0; d <= max; d++) {
    const next: State[] = []
    for (const u of frontier) {
      if (!u.menu && u.e >= 0) {
        const c = cs[cid(m, u)]
        for (const a of [-1, c.d])
          for (const b of [-1, c.b]) {
            const z = [c.i, a, b].join()
            if (!cost.has(z)) cost.set(z, d)
          }
      }
      if (d === max) continue
      for (const v of expand(u, rules)) {
        const code = enc(v)
        if (!unique.has(code)) {
          unique.add(code)
          next.push(v)
        }
      }
    }
    frontier = next
  }
  return cost
}
const g = new Graph(m, rules.cut)
let tested = 0
for (const [p, config, depth] of [
  [source(m, 0, 0, 7, 1104), rules, 7],
  [source(m, 1, 1, 0, 1104), rules, 6],
  [source(m, 2, 2, 7, 1379), rules, 6],
  [source(m, 2, 1, 4, 1443), { ...rules, reset: false }, 6],
  [source(m, 4, 0, 9, 1443), { ...rules, rank: false }, 6],
  [source(m, 3, 2, 5, -2), rules, 6],
  [source(m, 4, 3, 7, 1379), { ...rules, type: false, diff: false, menu: false }, 10],
  [
    source(
      m,
      4,
      1,
      6,
      views[6].findIndex((k, i) => k !== views[7][i]),
    ),
    rules,
    6,
  ],
] satisfies [Point, Rules, number][]) {
  const tree = g.tree(p, config),
    costs = bfs(p, config, depth)
  if (p.e === 1104 && p.f === 0) assert.equal(costs.get('1379,-1,-1'), 7)
  for (let i = 0; i < songs.length; i++)
    for (let b = -1; b <= 1; b++)
      for (let d = -1; d <= 4; d++) {
        const goal = { i, d, b },
          result = tree.lookup(goal),
          real = costs.get([i, d, b].join())
        if (real !== undefined || (result?.total ?? Infinity) <= depth)
          assert.equal(result?.total, real, JSON.stringify({ goal, p }))
        if (!result) continue
        if (p.e === 1104 && p.f === 0) assert.ok(published[i] <= config.cut)
        const route = tree.route(goal)
        assert(route)
        assert.equal(route.first, route.steps[0]?.a ?? -1)
        let here = p,
          n = 0
        for (const step of route.steps) {
          if (step.a === 7) assert.equal(step.cost, menuKeys(here, step.p, config.rank).length)
          n += step.cost
          here = step.p
        }
        assert.equal(n, result.total)
        const c = cs[cid(m, here)]
        assert.equal(c.i, i)
        if (b >= 0) assert.equal(c.b, b)
        if (d >= 0) assert.equal(c.d, d)
      }
  tested += costs.size
}
console.log('Independent BFS target comparisons', tested)
for (const v of [m.level14, m.speed16, m.date11, m.speed12, m.boundary]) {
  const p = { f: v.f, s: v.s, r: 'r' in v && Array.isArray(v.r) ? v.r[0] : 7, e: v.seq[0] }
  const a = tabs[p.f][p.s][p.r][v.t],
    seen = observed(m, p, a)
  for (const e of v.seq.slice(0, -1)) assert(seen.has(a.indexOf(e)))
  if (v === m.date11 || v === m.boundary) assert(seen.has(a.length - 1))
}
console.log('OK')
