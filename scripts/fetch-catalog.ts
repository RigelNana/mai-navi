import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const LXNS_SONGS_URL = 'https://maimai.lxns.net/api/v0/maimai/song/list'
const DF_SONGS_URL = 'https://www.diving-fish.com/api/maimaidxprober/music_data'

const safe = process.argv.includes('--safe')

async function fetchText(url: string, timeoutMs = 15000): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`)
    return await res.text()
  } finally {
    clearTimeout(timer)
  }
}

const prevLx = readFileSync('data/lx.json', 'utf8')
const prevDf = readFileSync('data/df.json', 'utf8')
const prevCn = readFileSync('src/cn.json', 'utf8')

const restore = () => {
  writeFileSync('data/lx.json', prevLx)
  writeFileSync('data/df.json', prevDf)
  writeFileSync('src/cn.json', prevCn)
}

try {
  const [lxRaw, dfRaw] = await Promise.all([fetchText(LXNS_SONGS_URL), fetchText(DF_SONGS_URL)])

  const lxParsed = JSON.parse(lxRaw) as { songs?: unknown[] }
  const dfParsed = JSON.parse(dfRaw) as unknown[]
  if (!Array.isArray(lxParsed.songs) || lxParsed.songs.length < 1000) {
    throw new Error('Unexpected LXNS song list payload')
  }
  if (!Array.isArray(dfParsed) || dfParsed.length < 1000) {
    throw new Error('Unexpected Diving-Fish music_data payload')
  }

  writeFileSync('data/lx.json', lxRaw)
  writeFileSync('data/df.json', dfRaw)

  execFileSync(process.execPath, ['scripts/cn.ts', '--write'], { stdio: 'inherit' })
  console.log(
    `Synced live song catalogs (LXNS: ${lxParsed.songs.length} songs, Diving-Fish: ${dfParsed.length} entries)`,
  )
} catch (err) {
  restore()
  if (safe) {
    console.warn(
      `Warning: live catalog sync skipped (${err instanceof Error ? err.message : String(err)}). Using checked-in snapshots.`,
    )
    process.exit(0)
  }
  throw err
}
