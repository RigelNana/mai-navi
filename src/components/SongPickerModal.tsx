import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Search, Shuffle, X } from 'lucide-react'
import { useCatalog } from '@/lib/catalog'
import { getHighlightSegments, type SearchMatch } from '@/lib/search'
import { cn } from '@/lib/utils'
import { ModalDialog } from './ui/dialog'
import { Jacket } from './ui/jacket'
import { ChartBadge } from './ui/chart-badge'
import { SegmentedControl } from './ui/segmented'

type ScopeTab = 'all' | 'recent'

function Highlighted({ text, query }: { text: string; query: string }) {
  const segs = useMemo(() => getHighlightSegments(text, query), [text, query])
  return (
    <>
      {segs.map((seg, idx) =>
        seg.hit ? (
          <span
            key={idx}
            className="font-semibold text-[var(--accent-fg)] underline decoration-[var(--accent)]/40 decoration-2 underline-offset-2"
          >
            {seg.text}
          </span>
        ) : (
          <span key={idx}>{seg.text}</span>
        ),
      )}
    </>
  )
}

export function SongPickerModal({
  open,
  mode,
  cut,
  preferenceLayer,
  recent,
  onSelectSong,
  onSelectRandom,
  onClose,
}: {
  open: boolean
  mode: 'start' | 'goal'
  cut: string
  preferenceLayer: number
  recent: number[]
  onSelectSong: (songId: number) => void
  onSelectRandom?: () => void
  onClose: () => void
}) {
  const { catalog, songs, cs, views, title, isActive, search } = useCatalog()
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState<ScopeTab>('all')
  const [activeIndex, setActiveIndex] = useState(0)
  const [scrollEl, setScrollEl] = useState<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const lastPointer = useRef<{ x: number; y: number }>({ x: -1, y: -1 })

  const allSongs = useMemo(
    () => catalog.O[4][0][0][0].filter((id) => isActive(id, cut)),
    [catalog, cut, isActive],
  )
  const recentSongs = useMemo(
    () => recent.filter((id) => isActive(id, cut)),
    [recent, cut, isActive],
  )

  const items: { id: number; match?: SearchMatch }[] = useMemo(() => {
    if (!open) return []
    const trimmed = query.trim()
    if (trimmed) {
      return search(trimmed, cut).map((m) => ({ id: m.id, match: m }))
    }
    if (scope === 'recent') return recentSongs.map((id) => ({ id }))
    const combined = [...new Set([...recentSongs.slice(0, 6), ...allSongs])]
    return combined.map((id) => ({ id }))
  }, [open, query, scope, search, cut, recentSongs, allSongs])

  const clampedIndex = items.length > 0 ? Math.min(activeIndex, items.length - 1) : -1

  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollEl,
    estimateSize: () => 62,
    overscan: 6,
    initialRect: { width: 540, height: 420 },
  })

  useLayoutEffect(() => {
    if (open && scrollEl) virtualizer.measure()
  }, [open, scrollEl, virtualizer])

  useEffect(() => {
    if (!open) {
      inputRef.current?.blur()
      return
    }
    setQuery('')
    setScope('all')
    setActiveIndex(0)
    if (scrollEl) scrollEl.scrollTop = 0
  }, [open])

  useEffect(() => {
    setActiveIndex(0)
    if (scrollEl) scrollEl.scrollTop = 0
  }, [query, scope, scrollEl])

  const moveSelection = (nextIndex: number) => {
    if (!items.length) return
    const wrapped = (nextIndex + items.length) % items.length
    setActiveIndex(wrapped)
    virtualizer.scrollToIndex(wrapped, { align: 'auto' })
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      moveSelection(clampedIndex + 1)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      moveSelection(clampedIndex - 1)
    } else if (e.key === 'PageDown') {
      e.preventDefault()
      moveSelection(Math.min(items.length - 1, clampedIndex + 8))
    } else if (e.key === 'PageUp') {
      e.preventDefault()
      moveSelection(Math.max(0, clampedIndex - 8))
    } else if (e.key === 'Enter' && clampedIndex >= 0) {
      e.preventDefault()
      onSelectSong(items[clampedIndex].id)
    }
  }

  const matchBadgeText = (m?: SearchMatch) => {
    if (!m) return null
    if (m.field === 'alias' && m.hint) return `别名 · ${m.hint}`
    if (m.field === 'id' && m.hint) return m.hint
    if (m.field === 'level' && m.hint) return m.hint
    if (m.field === 'artist') return '曲师'
    if (m.field === 'kana') return '读音'
    return null
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={mode === 'start' ? '选择起点歌曲' : '选择目标歌曲'}
      maxWidth="max-w-[560px]"
      autoFocusInput
      bodyClassName="flex flex-col overflow-hidden p-0"
      footer={
        <div className="flex items-center justify-between gap-3 text-xs text-[var(--fg-muted)]">
          <span className="tnum">
            {query.trim() ? `匹配 ${items.length} 首` : `共 ${items.length} 首`}
          </span>
          <span className="hidden text-[11.5px] text-[var(--fg-muted)] sm:inline">
            ↑↓ 选择 · Enter 确认 · Esc 关闭
          </span>
        </div>
      }
    >
      <div className="shrink-0 border-b border-[var(--border-subtle)] px-4 pt-3.5 pb-3">
        <div className="flex h-11 items-center gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)]/70 px-3.5 transition-colors duration-150 focus-within:border-[var(--accent)] focus-within:bg-[var(--bg-surface)]">
          <Search size={17} className="shrink-0 text-[var(--fg-muted)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="搜索歌曲"
            placeholder="曲名、曲师、别名、罗马音、ID 或等级"
            className="min-w-0 flex-1 bg-transparent text-[16px] text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:outline-none sm:text-sm"
          />
          {query && (
            <button
              type="button"
              aria-label="清空搜索词"
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
              className="inline-flex size-7 items-center justify-center rounded-md text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg-primary)]"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          {!query.trim() ? (
            <SegmentedControl
              layoutId="picker-scope-pill"
              ariaLabel="列表范围"
              size="xs"
              value={scope}
              options={[
                { value: 'all', label: '全部曲目' },
                {
                  value: 'recent',
                  label: `最近选过${recentSongs.length ? ` (${recentSongs.length})` : ''}`,
                },
              ]}
              onChange={setScope}
            />
          ) : (
            <span className="text-xs text-[var(--fg-muted)]">支持多词空格组合，如 “yoasobi 13”</span>
          )}

          {mode === 'start' && onSelectRandom && (
            <button
              type="button"
              onClick={onSelectRandom}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg-primary)] active:scale-96"
            >
              <Shuffle size={13} />
              停在组尾 RANDOM
            </button>
          )}
        </div>
      </div>

      <div
        ref={setScrollEl}
        role="listbox"
        aria-label="搜索结果列表"
        className="flex h-[min(420px,54dvh)] min-h-[260px] flex-1 flex-col overflow-y-auto overscroll-contain p-2"
      >
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <p className="text-sm font-medium text-[var(--fg-secondary)]">
              {query.trim() ? '没有找到匹配的曲目' : '还没有最近选曲记录'}
            </p>
            <p className="mt-1 text-xs text-[var(--fg-muted)]">
              {query.trim()
                ? '试试更短的关键词、曲师名、罗马音或常用别名'
                : '选择任意起点或目标歌曲后会自动记录在这里'}
            </p>
          </div>
        ) : (
          <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
            {virtualizer.getVirtualItems().map((vRow) => {
              const item = items[vRow.index]
              const song = songs[item.id]
              const chart = cs[views[preferenceLayer][item.id]]
              const isSelected = vRow.index === clampedIndex
              const reason = matchBadgeText(item.match)

              return (
                <div
                  key={item.id}
                  role="option"
                  aria-selected={isSelected}
                  onPointerMove={(e) => {
                    if (e.clientX !== lastPointer.current.x || e.clientY !== lastPointer.current.y) {
                      lastPointer.current = { x: e.clientX, y: e.clientY }
                      if (activeIndex !== vRow.index) setActiveIndex(vRow.index)
                    }
                  }}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: vRow.size,
                    transform: `translateY(${vRow.start}px)`,
                  }}
                  className={cn(
                    'flex items-center rounded-xl px-2.5 transition-colors duration-75',
                    isSelected ? 'bg-[var(--bg-subtle)]' : 'bg-transparent',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSong(item.id)}
                    className="group flex min-w-0 flex-1 items-center gap-3 py-1.5 text-left focus-visible:outline-none"
                  >
                    <Jacket songId={item.id} size={42} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[14px] font-semibold text-[var(--fg-primary)]">
                          <Highlighted text={title(item.id)} query={query} />
                        </span>
                        {reason && (
                          <span className="shrink-0 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-fg)]">
                            {reason}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--fg-muted)]">
                        <span className="truncate">
                          <Highlighted text={song.artist || '—'} query={query} />
                        </span>
                        {song.cnId != null && (
                          <span className="tnum hidden shrink-0 opacity-70 sm:inline">
                            #{song.cnId}
                          </span>
                        )}
                      </div>
                    </div>
                    {chart && (
                      <>
                        <ChartBadge chart={chart} compact aligned className="sm:hidden" />
                        <ChartBadge chart={chart} aligned className="hidden sm:inline-flex" />
                      </>
                    )}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </ModalDialog>
  )
}
