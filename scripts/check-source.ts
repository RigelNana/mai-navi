import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { type Catalog, types, diffs } from '../src/model.ts'
import { type Legacy, read, legacyFile, matrixFile } from './data.ts'
const m = read<Catalog>(matrixFile)
const bytes = readFileSync(process.argv[2] ?? legacyFile)
const d: Legacy = JSON.parse(bytes.toString('utf8'))
const hash = createHash('sha256').update(bytes).digest('hex')
assert.equal(d.catalog.length, m.songs.length)
assert.equal(d.charts.length, m.cs.length)
let n = 0
for (const a of d.catalog) {
  const i = a.id,
    b = m.songs[i]
  assert.deepEqual(
    [a.title, a.kana, a.artist, a.bpm, a.genre, a.titleGroup, a.version, a.date],
    [b.name, b.kana, b.artist, b.bpm, m.T[0][b.g], m.T[1][b.k], m.T[3][b.v], m.published[i]],
  )
}
const idx = new Map(m.cs.map((c) => [c.id, c]))
assert.equal(idx.size, m.cs.length)
for (const a of d.charts) {
  const b = idx.get(a.id)
  assert(b)
  assert.deepEqual(
    [a.songId, a.type, a.difficulty, a.lv, a.date, a.estimatedDate],
    [b.i, types[b.b], diffs[b.d], m.T[2][b.l], b.date, b.est],
  )
}
for (let f = 0; f < 5; f++)
  for (const [t, tab] of m.T[f].entries()) {
    const row = m.O[f][0][0][t]
    if (f === 2)
      assert.deepEqual(
        row.map((k) => m.cs[k].id),
        d.chartOrders.find((o) => o.sort === 'songtitle' && o.tab === tab)?.chartIds,
      )
    else
      assert.deepEqual(
        row,
        d.orders.find(
          (o) => o.filter === m.F[f].toLowerCase() && o.sort === 'songtitle' && o.tab === tab,
        )?.ids,
      )
    n++
  }
const manual = Object.entries(d.project.recorded).filter(([key]) => JSON.parse(key)[0] !== 'rank')
for (const [key, list] of manual) {
  const [filter, sort, tab, diff] = JSON.parse(key)
  const f = m.F.findIndex((x) => x.toLowerCase() === filter),
    s = ['songtitle', 'lv', 'date', 'bpm'].indexOf(sort),
    t = m.T[f].indexOf(tab)
  if (!list.length) continue
  const seq = m.O[f][s][s === 1 ? (diff || 0) * 2 : 0][t]
  const j = seq.indexOf(list[0])
  assert.deepEqual(seq.slice(j, j + list.length), list)
}
console.log({
  hash,
  songs: d.catalog.length,
  charts: d.charts.length,
  titleTabs: n,
  manual: manual.length,
  ranks: d.charts.filter((c) => c.rank !== '未录入').length,
})
