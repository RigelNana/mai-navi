import { createContext, useContext, useState } from 'react'
import { Disc3, Shuffle } from 'lucide-react'
import { useCatalog } from '@/lib/catalog'
import { cn } from '@/lib/utils'

export const JacketOnlineContext = createContext(true)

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
  const [loadedId, setLoadedId] = useState(-1)

  const urlIdx = attempt.id === songId ? attempt.idx : 0
  const urls = online && songId >= 0 ? jacketUrls(songId) : []
  const src = urls[urlIdx] ?? ''
  const isLoaded = loadedId === songId && Boolean(src)

  if (songId < 0) {
    return (
      <span
        style={{ width: size, height: size }}
        className={cn(
          'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-fg)]',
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
          key={`${songId}-${urlIdx}`}
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoadedId(songId)}
          onError={() => setAttempt({ id: songId, idx: urlIdx + 1 })}
          className={cn(
            'absolute inset-0 size-full object-cover transition-[opacity,transform] duration-200 group-hover:scale-[1.04]',
            isLoaded ? 'opacity-100' : 'opacity-0',
          )}
        />
      )}
    </span>
  )
}
