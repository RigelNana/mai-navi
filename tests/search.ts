import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import type { Catalog } from '../src/model.ts'
import { buildProfile, CN, type CNData } from '../src/profiles.ts'
import { createSearchIndex, getHighlightSegments } from '../src/lib/search.ts'

const base = JSON.parse(readFileSync('src/matrix.json', 'utf8')) as Catalog
const cnData = JSON.parse(readFileSync('src/cn.json', 'utf8')) as CNData
const cnCatalog = buildProfile(base, cnData, { cut: CN })

const fullIndex = createSearchIndex(base)
const cnIndex = createSearchIndex(cnCatalog)

// 1. No tier-cutoff truncation: "love" must include True Love Song AND prefix matches
const loveHits = fullIndex.search('love').map((r) => base.songs[r.id].name)
assert(loveHits.length >= 12, `Expected >= 12 hits for "love", got ${loveHits.length}`)
assert(loveHits.includes('True Love Song'), '"love" should still include True Love Song')

// 2. Artist search works
const yoasobiHits = fullIndex.search('YOASOBI')
assert(yoasobiHits.length >= 2, `Expected YOASOBI artist matches, got ${yoasobiHits.length}`)
assert(yoasobiHits.some((r) => base.songs[r.id].name === 'アイドル'))

const decoHits = fullIndex.search('DECO*27')
assert(decoHits.length >= 5, `Expected DECO*27 artist matches, got ${decoHits.length}`)

// 3. Special Latin folding (solips -> sølips)
const solipsHits = fullIndex.search('solips')
assert.equal(base.songs[solipsHits[0]?.id]?.name, 'sølips')

// 4. Simplified Chinese -> Japanese Kanji folding
const yureiHits = fullIndex.search('幽灵东京')
assert.equal(base.songs[yureiHits[0]?.id]?.name, '幽霊東京')

const senbonHits = fullIndex.search('千本樱')
assert.equal(base.songs[senbonHits[0]?.id]?.name, '千本桜')

// 5. Community aliases
assert.equal(base.songs[fullIndex.search('白潘')[0]?.id]?.name, 'PANDORA PARADOXXX')
assert.equal(base.songs[fullIndex.search('强风大背头')[0]?.id]?.name, '強風オールバック')
assert.equal(base.songs[fullIndex.search('兔兔摇')[0]?.id]?.name, 'Usagi Flap')

// 6. Romaji matching against dakuten-stripped kana
assert.equal(base.songs[fullIndex.search('tsunagite')[0]?.id]?.name, '系ぎて')
assert(fullIndex.search('senbonzakura').some((r) => base.songs[r.id].name === '千本桜'))

// 7. CN ID matching
const cn8 = cnIndex.search('8')
assert.equal(cnCatalog.songs[cn8[0]?.id]?.name, 'True Love Song')
const cnHash8 = cnIndex.search('#8')
assert.equal(cnCatalog.songs[cnHash8[0]?.id]?.name, 'True Love Song')

// 8. Multi-token + level filtering
const pandora15 = fullIndex.search('pandora 15')
assert.equal(base.songs[pandora15[0]?.id]?.name, 'PANDORA PARADOXXX')

// 9. Highlight segments preserve original characters exactly
const segs = getHighlightSegments('True Love Song', 'love')
assert.equal(segs.map((s) => s.text).join(''), 'True Love Song')
assert(segs.some((s) => s.hit && s.text === 'Love'))

console.log('Search engine OK: multi-field, aliases, CJK/Latin folding, romaji, artist, CN ID, level tokens')
