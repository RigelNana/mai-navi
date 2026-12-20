import { createContext, useContext, useState } from 'react'
import { Disc3, Shuffle } from 'lucide-react'
import { useCatalog } from '@/lib/catalog'
import { cn } from '@/lib/utils'

export const JacketOnlineContext = createContext(true)

// Session-level memory cache so reopening dropdowns/modals paints already-loaded
// jackets on the first frame with zero reload, zero placeholder flash, and no retry of dead URLs.
const resolvedUrlCache = new Map<number, string>()
const loadedUrlSet = new Set<string>()

export function Jacket({
  songId,
  size = 44,
  className,
}: {
  songId: number
  size?: number
  className?: string
}) {
  const { jacketUrls } = useCatalog()
  const online = useContext(JacketOnlineContext)
  const [attempt, setAttempt] = useState<{ id: number; idx: number }>({ id: songId, idx: 0 })
  const [loadedSrc, setLoadedSrc] = useState<string>('')

  const cachedSrc = online && songId >= 0 ? resolvedUrlCache.get(songId) : undefined
  const urlIdx = attempt.id === songId ? attempt.idx : 0
  const urls = online && songId >= 0 ? jacketUrls(songId) : []
  const src = cachedSrc ?? urls[urlIdx] ?? ''
  const alreadyLoaded = Boolean(src) && loadedUrlSet.has(src)
  const isLoaded = alreadyLoaded || (Boolean(src) && loadedSrc === src)

  if (songId < 0) {
    return (
      <span
        style={{ width: size, height: size }}
        className={cn(
          'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--accent-soft)] text-[var(--accent-fg)]',
          className,
        )}
      >
        <Shuffle size={Math.round(size * 0.44)} strokeWidth={2} />
      </span>
    )
  }

  return (
    <span
      style={{ width: size, height: size }}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-black/[0.08] bg-[var(--bg-subtle)] text-[var(--fg-muted)] dark:border-white/[0.08]',
        className,
      )}
    >
      {!isLoaded && <Disc3 size={Math.round(size * 0.44)} strokeWidth={1.75} className="opacity-50" />}
      {src && (
        <img
          key={`${songId}-${src}`}
          src={src}
          alt=""
          loading={alreadyLoaded ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => {
            resolvedUrlCache.set(songId, src)
            loadedUrlSet.add(src)
            setLoadedSrc(src)
          }}
          onError={() => {
            if (cachedSrc === src) resolvedUrlCache.delete(songId)
            setAttempt({ id: songId, idx: urlIdx + 1 })
          }}
          className={cn(
            'absolute inset-0 size-full object-cover',
            !alreadyLoaded && 'transition-opacity duration-200',
            isLoaded ? 'opacity-100' : 'opacity-0',
          )}
        />
      )}
    </span>
  )
}
