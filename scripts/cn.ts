import assert from 'node:assert/strict'
import { writeFileSync, readFileSync } from 'node:fs'
import { read, matrixFile } from './data.ts'
import type { CNData } from '../src/profiles.ts'
import type { Catalog } from '../src/model.ts'
type Difficulty = {
  difficulty: number
  level: string
  level_value: number
  release_date: string
  locked?: boolean
}
type LX = {
  songs: {
    id: number
    title: string
    genre: string
    bpm: number
    artist: string
    version: number
    release_date: string
    disabled?: boolean
    difficulties: Partial<Record<'standard' | 'dx', Difficulty[]>>
  }[]
  genres: { genre: string; title: string }[]
  versions: { title: string; version: number }[]
}
type DF = {
  id: string
  title: string
  type: string
  ds: number[]
  level: string[]
  basic_info: { artist: string; bpm: number; genre: string }
}
const base = read<Catalog>(matrixFile),
  lx = read<LX>('data/lx.json'),
  df = read<DF[]>('data/df.json')
const byID = new Map(df.filter((s) => +s.id < 100000).map((s) => [+s.id, s]))
const out: CNData = {
  genres: lx.genres.slice(0, 6).map((x) => x.title),
  versions: lx.versions.map((x) => x.title),
  rows: [],
}
const day = (s: string) => {
  assert.match(s, /^\d{4}-\d\d-\d\d$/)
  return s.replaceAll('-', '')
}
const level = (s: string) => {
  const n = base.T[2].indexOf(s)
  assert(n >= 0, s)
  return n
}
const version = (v: number) => {
  const n = lx.versions.filter((x) => x.version <= v).length - 1
  assert(n >= 0)
  return n
}
const added = base.songs.length
assert.equal(added, 1467)
const omitted: string[] = []
for (const s of lx.songs) {
  if (!s.difficulties.standard?.length && !s.difficulties.dx?.length) continue
  if (s.disabled) {
    omitted.push(s.title)
    continue
  }
  const hits = base.songs.flatMap((song, i) => (song.name === s.title ? [i] : []))
  const i: number | undefined =
    s.id === 1865
      ? added
      : hits.length === 1
        ? hits[0]
        : hits.find((j) => base.songs[j].artist === s.artist)
  assert(i !== undefined, s.title)
  if (i === added) assert.equal(s.title, '少女A')
  const g = lx.genres.findIndex((x) => x.genre === s.genre)
  assert(g >= 0 && g < out.genres.length)
  const song = {
    ...(base.songs[i] ?? { kana: 'シヨウシヨA', pos: 318.5, k: 2, sk: 428, extra: '' }),
    cnId: s.id,
    name: s.title,
    artist: s.artist,
    bpm: s.bpm,
    g,
    v: version(s.version),
  }
  const charts: CNData['rows'][number]['charts'] = []
  for (const [b, kind] of (['standard', 'dx'] as const).entries()) {
    const a = s.difficulties[kind]
    if (!a?.length) continue
    const id = s.id + 10000 * b,
      other = byID.get(id)
    assert(other && other.type === (b ? 'DX' : 'SD'), s.title + ' ' + id)
    assert.deepEqual(
      other.level,
      a.map((c) => c.level),
    )
    assert.deepEqual(
      other.ds,
      a.map((c) => c.level_value),
    )
    byID.delete(id)
    assert(a.length === 4 || a.length === 5)
    const date = day(a[0].release_date)
    a.forEach((c, d) => {
      assert.equal(c.difficulty, d)
      assert.equal(!!c.locked, !!a[0].locked)
      charts.push({
        i,
        b,
        d,
        l: level(c.level),
        ds: Math.round(c.level_value * 10),
        date,
        est: false,
        id: id * 10 + d,
        locked: !!c.locked,
      })
    })
  }
  out.rows.push({ i, song, date: day(s.release_date), charts })
}
assert.deepEqual(omitted.sort(), ['テトリス', 'モニタリング'].sort())
// Waterfish alone still lists this song. Opt in only, with its original CN event date as an estimate.
assert.deepEqual([...byID.keys()], [11639])
const z = byID.get(11639)!,
  i = added + 1,
  date = '20250305'
assert.equal(z.title, 'Burn My Soul')
out.rows.push({
  i,
  date,
  optional: true,
  song: {
    name: z.title,
    artist: z.basic_info.artist,
    cnId: 1639,
    bpm: z.basic_info.bpm,
    g: out.genres.indexOf(z.basic_info.genre),
    k: 10,
    kana: 'BURNMYSOUL',
    v: version(24000),
    pos: 872.5,
    sk: base.songs.length + 1,
    extra: '',
  },
  charts: z.ds.map((ds, d) => ({
    i,
    b: 1,
    d,
    l: level(z.level[d]),
    ds: Math.round(ds * 10),
    date,
    est: true,
    id: 116390 + d,
    locked: false,
  })),
})
assert.equal(new Set(out.rows.map((x) => x.i)).size, out.rows.length)
const path = 'src/cn.json',
  payload = JSON.stringify(out)
if (process.argv.includes('--write')) writeFileSync(path, payload)
else assert(readFileSync(path, 'utf8') === payload, 'Run npm run data')
console.log('CN1.60', out.rows.length - 1, 'songs + optional Burn My Soul, disabled:', omitted)
