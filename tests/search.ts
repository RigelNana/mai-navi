import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import type { Catalog } from '../src/model.ts'
import { buildProfile, CN, type CNData } from '../src/profiles.ts'
import { mergeExternalAliases } from '../src/lib/aliases.ts'
import { createSearchIndex, getHighlightSegments } from '../src/lib/search.ts'

const base = JSON.parse(readFileSync('src/matrix.json', 'utf8')) as Catalog
const cnData = JSON.parse(readFileSync('src/cn.json', 'utf8')) as CNData
const cnCatalog = buildProfile(base, cnData, { cut: CN, burn: true })

const cnIdByLocal = new Map<number, number>()
cnCatalog.songs.forEach((song, id) => {
  if (song.cnId != null) cnIdByLocal.set(id, song.cnId)
})

// Verify dynamic alias merging (LXNS + Yuzuchan STD/DX ID + exact title fallback + emoji safety)
const merged = mergeExternalAliases(
  cnCatalog.songs,
  cnIdByLocal,
  {
    aliases: [
      { song_id: 834, aliases: ['潘', '潘多拉', '新手教程'] },
      { song_id: 22, aliases: ['🐴', '阴超市', '马叫'] },
      { song_id: 1694, aliases: ['强风大背头', '强风'] },
    ],
  },
  {
    content: [
      { SongID: 834, Name: 'PANDORA PARADOXXX', Alias: ['白潘', '潘多拉'] },
      { SongID: 11663, Name: '系ぎて', Alias: ['系', '6a级景区'] },
      { SongID: 999999, Name: 'Usagi Flap', Alias: ['兔兔摇', '小兔'] },
    ],
  },
)

assert.equal(merged.songCount, 5)
const fullIndex = createSearchIndex(base, merged.aliases)
const cnIndex = createSearchIndex(cnCatalog, merged.aliases)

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

// 5. Dynamic community aliases (LXNS cnId, Yuzuchan DX 10000+cnId, title fallback, emoji alignment)
assert.equal(base.songs[fullIndex.search('潘')[0]?.id]?.name, 'PANDORA PARADOXXX')
assert.equal(base.songs[fullIndex.search('白潘')[0]?.id]?.name, 'PANDORA PARADOXXX')
assert.equal(base.songs[fullIndex.search('6a级景区')[0]?.id]?.name, '系ぎて')
assert.equal(base.songs[fullIndex.search('强风大背头')[0]?.id]?.name, '強風オールバック')
assert.equal(base.songs[fullIndex.search('兔兔摇')[0]?.id]?.name, 'Usagi Flap')
assert.equal(fullIndex.search('阴超市')[0]?.hint, '阴超市')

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
