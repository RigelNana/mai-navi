import assert from 'node:assert/strict'
import { read, matrixFile } from '../scripts/data.ts'
import { Graph } from '../src/graph.ts'
import { type Catalog, type Rules, source, cid, tOf, oneOrder, exists, observed } from '../src/model.ts'
import { type CNData, CN, buildProfile, profileKey, relocate, availableGoal } from '../src/profiles.ts'
const base = read<Catalog>(matrixFile),
  data = read<CNData>('src/cn.json')
const rules: Rules = { cut: CN, menu: true, rank: true, diff: true, type: true, reset: true }
const old = buildProfile(base, data, rules),
  newest = buildProfile(base, data, { ...rules, direction: 'new' })
const unlocked = buildProfile(base, data, { ...rules, hideLocked: true })
const added = buildProfile(base, data, { ...rules, burn: true })
const ex = buildProfile(base, data, { cut: '20260723', direction: 'old' })
assert.equal(old.T[3].length, 21)
assert.equal(old.T[3][0], 'maimai')
assert.equal(old.T[3].at(-1), '舞萌DX 2027')
assert.deepEqual(newest.T[3], old.T[3].slice().reverse())
assert.deepEqual(ex.T[3], base.T[3].slice().reverse())
assert.equal(base.T[3][0], 'MAGiCAL')
assert.equal(old.visible?.filter(Boolean).length, 1307)
assert.equal(old.cs.length, 5611)
assert.equal(unlocked.visible?.filter(Boolean).length, 1283)
assert.equal(unlocked.cs.length, 5482)
assert.equal(added.cs.length, 5615)
assert.equal(old.visible?.[1468], false)
assert.equal(added.visible?.[1468], true)
assert.equal(added.songs[1468].name, 'Burn My Soul')
assert.equal(old.songs[1467].name, '少女A')
assert.equal(old.songs[1467].k, 2)
for (const i of [1298, 1300, 1379, 1468]) assert(!exists(old, i, CN))
assert(!exists(base, 1467, ''))
assert.equal(
  new Set(
    [
      rules,
      { ...rules, burn: true },
      { ...rules, hideLocked: true },
      { ...rules, direction: 'new' as const },
    ].map(profileKey),
  ).size,
  4,
)
const check = (m: Catalog, cut: string) => {
  const graph = new Graph(m, cut)
  const visible = m.songs.flatMap((_, i) => (exists(m, i, cut) ? [i] : []))
  const charts = m.cs.flatMap((c, k) => (exists(m, c.i, cut) ? [k] : []))
  for (const { f, s, r, n, ring } of graph.layers) {
    const rows = oneOrder(m, f, s, r, cut),
      nonempty = rows.flatMap((x, t) => (x.length ? [t] : []))
    assert.equal(ring.first, f === 3 && m.oldFirst ? nonempty.at(-1) : nonempty[0])
    assert.deepEqual(
      rows.flat().sort((a, b) => a - b),
      f === 2 ? charts : visible,
    )
    nonempty.forEach((t, j) => {
      const row = rows[t],
        prev = nonempty.at(j - 1)!,
        next = nonempty[(j + 1) % nonempty.length]
      if (m.visible) assert.equal(observed(m, { f, s, r, e: ~t }, row).size, 0)
      assert.equal(ring.move[0][row[0]], n + prev)
      assert.equal(ring.move[1][row.at(-1)!], n + t)
      assert.equal(ring.move[1][n + t], rows[next][0])
      assert.equal(ring.move[2][row[0]], n + prev)
      assert.equal(ring.move[3][row[0]], rows[next][0])
      let prevKey = -1
      for (const e of row) {
        const p = { f, s, r, e },
          c = m.cs[cid(m, p)]
        assert.equal(tOf(m, p), t)
        if (m.visible) {
          const k = [m.songs[c.i].pos, c.l * 1000 + c.ds!, Number(c.date), m.songs[c.i].bpm][s]
          assert(k >= prevKey)
          prevKey = k
        }
      }
    })
  }
  return graph
}
const a = check(old, CN),
  b = check(newest, CN)
check(unlocked, CN)
check(added, CN)
check(ex, '20260723')
for (let f = 0; f < 5; f++)
  for (let s = 0; s < 4; s++)
    for (let r = 0; r < 10; r++) {
      const x = oneOrder(old, f, s, r, CN)
      assert.deepEqual(oneOrder(newest, f, s, r, CN), f === 3 ? x.slice().reverse() : x)
    }
const start = source(old, 3, 0, 7, 1104),
  goal = { i: 1259, d: -1, b: -1 }
const left = a.tree(start, rules),
  right = b.tree(start, { ...rules, direction: 'new' })
assert.equal(left.route(goal)?.total, 1)
assert.equal(left.route(goal)?.steps[0].a, 3)
assert((right.route(goal)?.total ?? 0) > 1)
assert.equal(left.route({ ...goal, i: 1300 }), null)
assert.throws(() => a.tree({ ...start, e: 1300 }, rules))
assert.equal(relocate(old, newest, { ...start, e: ~18 }, CN)?.e, ~2)
const red = source(base, 2, 1, 4, 532)
assert.equal(base.cs[red.e].ds, 90)
const cnRed = relocate(base, old, red, CN)!
assert.equal(old.cs[cnRed.e].ds, 107)
assert.equal(old.T[2][tOf(old, cnRed)], '10+')
assert.deepEqual(relocate(old, base, cnRed, ''), red)
assert.equal(old.cs[old.views[3][19]].ds, 90)
assert.equal(old.cs[old.views[2][532]].ds, 77)
assert.equal(relocate(old, base, source(old, 2, 0, 6, 1467), ''), null)
assert(availableGoal(old, CN, { i: 9, d: 3, b: 1 }))
assert(!availableGoal(unlocked, CN, { i: 9, d: 3, b: 1 }))
assert.equal(unlocked.cs[unlocked.views[7][9]].b, 0)
assert.equal(old.cs[old.views[7][9]].b, 1)
console.log(
  'CN, both directions, EX reversal and masks OK. アイドル → あいたい星人',
  left.route(goal)?.total,
  right.route(goal)?.total,
)
