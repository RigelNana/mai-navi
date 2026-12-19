import { sortKeyOf, compare } from '../src/order.ts'
// Build the complete index from the raw export and versioned evidence.
// The generated matrix is only read when checking reproducibility.
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { type Catalog, choice, types, diffs } from '../src/model.ts'
import { type Legacy, type Metadata, read, matrixFile, legacyFile } from './data.ts'
const legacy = read<Legacy>(legacyFile)
const { sortKey, rating, ...data } = read<Metadata>('data/reference.json')
const { seg, unplaced } = data
const { genre, title, version, all } = legacy.tabOrder
const T = [genre, title, legacy.chartTabs, version, all]
const titleOrder = legacy.orders.find((o) => o.filter === 'all' && o.sort === 'songtitle')
assert(titleOrder)
const positions = new Map(titleOrder.ids.map((id, j) => [id, j + 1]))
const songs = legacy.catalog.map((s, i) => {
  assert.equal(s.id, i)
  const pos = positions.get(i)
  const g = genre.indexOf(s.genre),
    k = title.indexOf(s.titleGroup),
    v = version.indexOf(s.version)
  assert(pos && sortKey[i] && Math.min(g, k, v) >= 0, 'Missing metadata for ' + i)
  return {
    name: s.title,
    kana: s.kana,
    artist: s.artist,
    bpm: s.bpm,
    sk: sortKey[i].sk,
    pos,
    g,
    k,
    v,
    extra: sortKey[i].extra,
  }
})
const cs = legacy.charts.map((raw) => {
  const b = types.indexOf(raw.type),
    d = diffs.indexOf(raw.difficulty),
    l = T[2].indexOf(raw.lv)
  assert(Math.min(b, d, l) >= 0 && raw.id in rating, 'Missing chart metadata for ' + raw.id)
  return {
    i: raw.songId,
    b,
    d,
    l,
    ds: rating[raw.id],
    date: raw.date,
    est: raw.estimatedDate,
    id: raw.id,
  }
})
const published = legacy.catalog.map((s) => s.date)
const bySong: number[][][] = songs.map(() => [[], []])
for (const [k, c] of cs.entries()) bySong[c.i][c.b][c.d] = k
const views = Array.from({ length: 10 }, (_, r) =>
  bySong.map((pair) => {
    const group = pair[r % 2].length ? pair[r % 2] : pair[1 - (r % 2)]
    return group[r >> 1] ?? group[3]
  }),
)
function apply(f: number, s: number, r: number, t: number, a: number[]) {
  const matching = seg.filter((v) => v.f === f && v.t === t && v.s === s && v.r.includes(r))
  const token = (k: number) => (f === 2 ? k : cs[k].i)
  const pin = (sequence: number[], at: number, pending: number[] = []) => {
    const drop = new Set([...sequence, ...pending])
    const rest = a.filter((k) => !drop.has(token(k)))
    assert.equal(drop.size + rest.length, a.length)
    const id = (e: number) => (f === 2 ? e : views[r][e])
    rest.splice(at, 0, ...sequence.map(id))
    a.splice(0, a.length, ...rest, ...pending.map(id))
  }
  if (matching[0]?.fresh) {
    pin(matching[0].seq, 0, unplaced[[f, s, r, t].join(',')] ?? [])
  } else if (f === 2 && matching.length) {
    pin(matching[0].seq, T[2][t] === '11+' ? a.findIndex((k) => (cs[k].ds ?? 999) >= 117) - 1 : 0)
  } else if (f === 0 && t === 1 && matching.length) {
    const [left, right] = matching
    assert.equal(left.seq.at(-1), right.seq[0])
    pin(
      [...left.seq, ...right.seq.slice(1)],
      a.findIndex((k) => (cs[k].ds ?? 999) >= 117),
    )
  } else
    for (const v of matching) {
      const ids = new Set(v.seq)
      pin(v.seq, r === 0 ? 0 : a.findIndex((k) => ids.has(token(k))))
    }
  return a.map(token)
}
const O = T.map((names, f) =>
  data.S.map((_, s) => {
    const keys = cs.map((_, k) => sortKeyOf(songs, cs, k, s))
    const orders: Record<number, number[][]> = {}
    for (let r = 0; r < 10; r++) {
      if (choice(f, s, r) !== r) continue
      const groups: number[][] = names.map(() => [])
      for (const k of f === 2 ? cs.keys() : views[r]) {
        const c = cs[k],
          m = songs[c.i]
        groups[[m.g, m.k, c.l, m.v, 0][f]].push(k)
      }
      orders[r] = groups.map((a, t) => {
        a.sort((a, b) => compare(keys[a], keys[b]))
        return apply(f, s, r, t, a)
      })
    }
    return orders
  }),
)

const { date11, speed12, level14, speed16, boundary, F, S } = data
const rebuilt: Catalog = {
  date11,
  speed12,
  level14,
  speed16,
  boundary,
  published,
  unplaced,
  songs,
  cs,
  T,
  O,
  views,
  seg,
  S,
  F,
}
if (process.argv.includes('--write')) {
  writeFileSync(matrixFile, JSON.stringify(rebuilt))
  console.log('Wrote ' + matrixFile)
} else {
  assert.deepEqual(rebuilt, read<Catalog>(matrixFile))
  console.log('All 20 mode orders and ten chart views match the generated index.')
}
