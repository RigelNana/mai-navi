import type { Song } from '../model.ts'
import { normalizeText } from './search.ts'

export const LXNS_ALIAS_URL = 'https://maimai.lxns.net/api/v0/maimai/alias/list'
export const YUZU_ALIAS_URL = 'https://www.yuzuchan.moe/api/maimaidx/maimaidxalias'

export type AliasMap = Record<string, string[]>

export type AliasState = {
  aliases: AliasMap
  sources: string[]
  songCount: number
  aliasCount: number
  updatedAt: number
}

export type LxnsAliasResponse = {
  aliases?: { song_id: number; aliases?: string[] }[]
}

export type YuzuAliasResponse = {
  content?: { SongID: number | string; Name?: string; Alias?: string[] }[]
}

const CACHE_KEY = 'mainavi.aliases.v2'
const CACHE_TTL_MS = 24 * 60 * 60 * 1000

export function mergeExternalAliases(
  songs: Song[],
  cnIdByLocal: Map<number, number>,
  lxData: LxnsAliasResponse | null,
  yuzuData: YuzuAliasResponse | null,
): { aliases: AliasMap; songCount: number; aliasCount: number } {
  const cnIdToLocal = new Map<number, number>()
  const titleToLocal = new Map<number | string, number>()

  for (const [localId, cnId] of cnIdByLocal.entries()) {
    cnIdToLocal.set(cnId, localId)
  }
  for (let i = 0; i < songs.length; i++) {
    const norm = normalizeText(songs[i].name)
    if (norm && !titleToLocal.has(norm)) titleToLocal.set(norm, i)
  }

  const buckets = new Map<number, { raw: string; norm: string }[]>()
  const titleNorms = songs.map((s) => normalizeText(s.name))

  const add = (localId: number, raw: string) => {
    if (localId < 0 || localId >= songs.length) return
    const trimmed = raw.trim()
    if (!trimmed) return
    const norm = normalizeText(trimmed)
    if (!norm || norm === titleNorms[localId]) return
    let list = buckets.get(localId)
    if (!list) {
      list = []
      buckets.set(localId, list)
    }
    if (!list.some((item) => item.norm === norm)) {
      list.push({ raw: trimmed, norm })
    }
  }

  if (Array.isArray(lxData?.aliases)) {
    for (const entry of lxData.aliases) {
      const localId = cnIdToLocal.get(Number(entry.song_id))
      if (localId == null || !Array.isArray(entry.aliases)) continue
      for (const alias of entry.aliases) {
        if (typeof alias === 'string') add(localId, alias)
      }
    }
  }

  if (Array.isArray(yuzuData?.content)) {
    for (const entry of yuzuData.content) {
      const rawId = Number(entry.SongID)
      let localId = cnIdToLocal.get(rawId)
      if (localId == null && rawId >= 10000 && rawId < 20000) {
        localId = cnIdToLocal.get(rawId - 10000)
      }
      if (localId == null && entry.Name) {
        localId = titleToLocal.get(normalizeText(entry.Name))
      }
      if (localId == null || !Array.isArray(entry.Alias)) continue
      for (const alias of entry.Alias) {
        if (typeof alias === 'string') add(localId, alias)
      }
    }
  }

  const aliases: AliasMap = {}
  let aliasCount = 0
  for (const id of [...buckets.keys()].sort((a, b) => a - b)) {
    const items = buckets.get(id)!
    if (items.length) {
      aliases[String(id)] = items.map((x) => x.raw)
      aliasCount += items.length
    }
  }

  return {
    aliases,
    songCount: Object.keys(aliases).length,
    aliasCount,
  }
}

export function readCachedAliases(): AliasState | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AliasState
    if (!parsed || typeof parsed.aliases !== 'object' || !parsed.songCount) return null
    return parsed
  } catch {
    return null
  }
}

function writeCachedAliases(state: AliasState) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota errors cleanly
  }
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 8000): Promise<T> {
  const controller = new AbortController()
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return (await res.json()) as T
  } finally {
    globalThis.clearTimeout(timer)
  }
}

export async function fetchLiveAliases(
  songs: Song[],
  cnIdByLocal: Map<number, number>,
  forceRefresh = false,
): Promise<AliasState> {
  const cached = readCachedAliases()
  if (!forceRefresh && cached && Date.now() - cached.updatedAt < CACHE_TTL_MS) {
    return cached
  }

  const [lxRes, yuzuRes] = await Promise.allSettled([
    fetchJsonWithTimeout<LxnsAliasResponse>(LXNS_ALIAS_URL),
    fetchJsonWithTimeout<YuzuAliasResponse>(YUZU_ALIAS_URL),
  ])

  const lxData = lxRes.status === 'fulfilled' ? lxRes.value : null
  const yuzuData = yuzuRes.status === 'fulfilled' ? yuzuRes.value : null

  const sources: string[] = []
  if (lxData?.aliases?.length) sources.push('落雪')
  if (yuzuData?.content?.length) sources.push('柚子厨')

  if (sources.length > 0) {
    const merged = mergeExternalAliases(songs, cnIdByLocal, lxData, yuzuData)
    const state: AliasState = {
      ...merged,
      sources,
      updatedAt: Date.now(),
    }
    writeCachedAliases(state)
    return state
  }

  // Fallback 1: stale localStorage cache when offline
  if (cached) return cached

  // Fallback 2: CI-fetched static snapshot (generated at build time, never hardcoded)
  try {
    const fallback = await fetchJsonWithTimeout<AliasState>('./aliases.json', 4000)
    if (fallback?.aliases && fallback.songCount > 0) return fallback
  } catch {
    // Ignore when no build-time fallback exists
  }

  return { aliases: {}, sources: [], songCount: 0, aliasCount: 0, updatedAt: 0 }
}
