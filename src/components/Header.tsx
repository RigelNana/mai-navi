import { Moon, Settings2, Sun } from 'lucide-react'
import { CN } from '@/profiles'
import type { ThemeMode } from '@/lib/theme'
import { SegmentedControl, type SegmentedOption } from './ui/segmented'

function BrandLogo() {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden
        className="shrink-0 rounded-[8px]"
      >
        <rect width="64" height="64" rx="16" className="fill-[var(--btn-primary-bg)]" />
        <circle
          cx="32"
          cy="32"
          r="20"
          className="stroke-[var(--btn-primary-fg)]"
          strokeWidth="3.4"
          strokeOpacity="0.22"
        />
        <path
          d="M32 12A20 20 0 0 1 52 32"
          className="stroke-[var(--accent)]"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M23.5 39.5L39 24M39 24H28.5M39 24V34.5"
          className="stroke-[var(--btn-primary-fg)]"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="22.5" cy="40.5" r="3" className="fill-[var(--accent)]" />
      </svg>
      <div className="flex items-baseline gap-2">
        <span className="text-[17px] font-bold tracking-[-0.03em] text-[var(--fg-primary)]">
          MaiNavi
        </span>
        <span className="hidden text-xs font-medium text-[var(--fg-muted)] sm:inline">
          舞萌选曲导航
        </span>
      </div>
    </div>
  )
}

export function Header({
  cut,
  onChangeRegion,
  themeMode,
  onToggleTheme,
  onOpenSettings,
}: {
  cut: string
  onChangeRegion: (cut: string) => void
  themeMode: ThemeMode
  onToggleTheme: () => void
  onOpenSettings: () => void
}) {
  const isCN = cut === CN
  const isSnapshot = cut !== CN && cut !== ''
  const isDark = themeMode === 'dark'

  const regionOptions: SegmentedOption<'cn' | 'global'>[] = [
    { value: 'cn', label: '国服 CN1.60', shortLabel: '国服' },
    {
      value: 'global',
      label: isSnapshot ? `快照 ${cut.slice(4, 6)}.${cut.slice(6)}` : '日服 / 国际服',
      shortLabel: isSnapshot ? `${cut.slice(4, 6)}.${cut.slice(6)}` : '日·国际',
    },
  ]

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between gap-2 px-4 sm:px-6">
        <BrandLogo />

        <div className="flex items-center gap-1.5 sm:gap-2">
          <SegmentedControl
            layoutId="header-region-pill"
            ariaLabel="切换曲库版本"
            size="sm"
            value={isCN ? 'cn' : 'global'}
            options={regionOptions}
            onChange={(next) => onChangeRegion(next === 'cn' ? CN : '')}
          />

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? '切换为日间模式' : '切换为夜间模式'}
            title={isDark ? '切换为日间模式' : '切换为夜间模式'}
            className="inline-flex size-8.5 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-secondary)] transition-[background-color,border-color,color,transform] duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg-primary)] active:scale-95"
          >
            <span key={themeMode} className="anim-icon-pop inline-flex">
              {isDark ? <Sun size={16} strokeWidth={2} /> : <Moon size={16} strokeWidth={2} />}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="导航设置"
            title="导航设置"
            className="inline-flex size-8.5 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-secondary)] transition-[background-color,border-color,color,transform] duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg-primary)] active:scale-95"
          >
            <Settings2 size={16} strokeWidth={2} />
          </button>
        </div>
      </div>
    </header>
  )
}
