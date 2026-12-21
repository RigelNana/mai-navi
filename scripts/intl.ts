import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { read, matrixFile } from './data.ts'
import type { Catalog } from '../src/model.ts'
import type { IntlData } from '../src/profiles.ts'

type ZetarakuSheet = {
  type: string
  difficulty: string
  internalLevel?: string | null
  internalLevelValue?: number | null
  regions?: {
    jp?: boolean
    intl?: boolean
    cn?: boolean
  }
}

type ZetarakuSong = {
  title: string
  artist: string
  sheets?: ZetarakuSheet[]
}

type ZetarakuData = {
  updateTime?: string
  songs: ZetarakuSong[]
}

const DIFF_NAMES = ['basic', 'advanced', 'expert', 'master', 'remaster'] as const
const TYPE_NAMES = ['std', 'dx'] as const

const base = read<Catalog>(matrixFile)
const zetaraku = read<ZetarakuData>('data/zetaraku.json')

const byTitle = new Map<string, ZetarakuSong[]>()
for (const song of zetaraku.songs) {
  const list = byTitle.get(song.title) ?? []
  list.push(song)
  byTitle.set(song.title, list)
}

const charts: number[] = []
const ds: Record<number, number> = {}
const intlSongs = new Set<number>()

for (let k = 0; k < base.cs.length; k++) {
  const c = base.cs[k]
  const ms = base.songs[c.i]
  const hits = byTitle.get(ms.name)
  assert(hits && hits.length > 0, `Missing song in zetaraku.json: ${ms.name}`)
  const zs = (hits.length === 1 ? hits[0] : hits.find((x) => x.artist === ms.artist)) ?? hits[0]
  const sh = zs.sheets?.find(
    (x) => x.type === TYPE_NAMES[c.b] && x.difficulty === DIFF_NAMES[c.d],
  )
  if (!sh?.regions?.intl) continue

  charts.push(k)
  intlSongs.add(c.i)
  if (sh.internalLevel != null && sh.internalLevelValue != null) {
    ds[k] = Math.round(sh.internalLevelValue * 10)
  }
}

assert(intlSongs.size >= 1300, `Unexpectedly few INTL songs: ${intlSongs.size}`)
assert(charts.length >= 5500, `Unexpectedly few INTL charts: ${charts.length}`)

const out: IntlData = {
  updatedAt: zetaraku.updateTime ?? new Date().toISOString(),
  charts,
  ds,
}

writeFileSync('src/intl.json', JSON.stringify(out))
console.log(
  `INTL ${intlSongs.size} songs, ${charts.length} charts (${Object.keys(ds).length} with internal levels), updated ${out.updatedAt}`,
)
