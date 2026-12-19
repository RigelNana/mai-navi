import { writeFileSync } from 'node:fs'
import { read, matrixFile } from './data.ts'
import type { Catalog } from '../src/model.ts'
import { buildProfile, CN, type CNData } from '../src/profiles.ts'
import {
  LXNS_ALIAS_URL,
  YUZU_ALIAS_URL,
  mergeExternalAliases,
  type LxnsAliasResponse,
  type YuzuAliasResponse,
} from '../src/lib/aliases.ts'

async function getJson<T>(url: string, timeoutMs = 12000): Promise<T | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

const base = read<Catalog>(matrixFile)
const cnData = read<CNData>('src/cn.json')
const cnFull = buildProfile(base, cnData, { cut: CN, burn: true })

const cnIdByLocal = new Map<number, number>()
cnFull.songs.forEach((song, id) => {
  if (song.cnId != null) cnIdByLocal.set(id, song.cnId)
})

const [lxData, yuzuData] = await Promise.all([
  getJson<LxnsAliasResponse>(LXNS_ALIAS_URL),
  getJson<YuzuAliasResponse>(YUZU_ALIAS_URL),
])

const sources: string[] = []
if (lxData?.aliases?.length) sources.push('落雪')
if (yuzuData?.content?.length) sources.push('柚子厨')

if (sources.length === 0) {
  console.warn('Warning: could not fetch external community aliases; skipping fallback snapshot.')
  process.exit(0)
}

const merged = mergeExternalAliases(cnFull.songs, cnIdByLocal, lxData, yuzuData)
const payload = {
  ...merged,
  sources,
  updatedAt: Date.now(),
}

writeFileSync('public/aliases.json', JSON.stringify(payload))
console.log(
  `Fetched live aliases (${sources.join(' + ')}): ${merged.songCount} songs, ${merged.aliasCount} aliases -> public/aliases.json`,
)
