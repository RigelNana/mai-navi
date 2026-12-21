import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { exists, source, type Catalog, type Rules } from '../src/model.ts'
import { buildProfile, CN, INTL, relocate, type CNData, type IntlData } from '../src/profiles.ts'
import { Graph } from '../src/graph.ts'

const base = JSON.parse(readFileSync('src/matrix.json', 'utf8')) as Catalog
const cn = JSON.parse(readFileSync('src/cn.json', 'utf8')) as CNData
const intl = JSON.parse(readFileSync('src/intl.json', 'utf8')) as IntlData

const intlRules: Rules = {
  cut: INTL,
  direction: 'auto',
  menu: true,
  rank: true,
  diff: true,
  type: true,
  reset: true,
}

const mIntl = buildProfile(base, cn, intlRules, intl)
assert.equal(mIntl.oldFirst, false, 'INTL defaults to new-first')
assert(mIntl.visible, 'INTL profile has visibility mask')
const visibleCount = mIntl.visible.filter(Boolean).length
assert(visibleCount >= 1300 && visibleCount < base.songs.length, `INTL visible count ${visibleCount}`)
assert.equal(mIntl.cs.length, intl.charts.length)

// Default start song (アイドル = 1104) & goal (Usagi Flap = 1379) should be routable in INTL
assert(exists(mIntl, 1104, INTL), 'アイドル exists in INTL')
const targetId = exists(mIntl, 1379, INTL) ? 1379 : mIntl.visible.findIndex((v, i) => v && i !== 1104)
const g = new Graph(mIntl, INTL)
const start = source(mIntl, 0, 0, 7, 1104)
const route = g.tree(start, intlRules).route({ i: targetId, d: -1, b: -1 })
assert(route && route.total > 0, 'INTL route found')

// Relocate between CN -> INTL -> JP
const mCN = buildProfile(base, cn, { ...intlRules, cut: CN }, intl)
const moved = relocate(mCN, mIntl, source(mCN, 0, 0, 7, 1104), INTL)
assert(moved && moved.e === 1104, 'Relocate CN -> INTL preserves song')

console.log(`INTL OK: ${visibleCount} songs, ${mIntl.cs.length} charts, route ${route.total} keys`)
