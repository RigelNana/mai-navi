import { memo, type MouseEvent } from 'react'
import { Moon, Settings2, Sun } from 'lucide-react'
import { CN, INTL } from '@/profiles'
import type { ThemeMode } from '@/lib/theme'
import { SegmentedControl, type SegmentedOption } from './ui/segmented'

function BrandLogo() {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width="30"
        height="30"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden
        className="shrink-0"
      >
        <rect width="64" height="64" rx="16" className="fill-[var(--bg-subtle)]" />
        <g
          className="stroke-[var(--fg-muted)]"
          strokeOpacity="0.3"
          strokeWidth="3.5"
          strokeLinecap="round"
        >
          <path d="M52.32 34.68A20.5 20.5 0 0 1 48.26 44.48" />
          <path d="M44.48 48.26A20.5 20.5 0 0 1 34.68 52.32" />
          <path d="M29.32 52.32A20.5 20.5 0 0 1 19.52 48.26" />
          <path d="M15.74 44.48A20.5 20.5 0 0 1 11.68 34.68" />
          <path d="M11.68 29.32A20.5 20.5 0 0 1 15.74 19.52" />
          <path d="M19.52 15.74A20.5 20.5 0 0 1 29.32 11.68" />
        </g>
        <g stroke="#38BDF8" strokeWidth="3.8" strokeLinecap="round">
          <path d="M34.68 11.68A20.5 20.5 0 0 1 44.48 15.74" />
          <path d="M48.26 19.52A20.5 20.5 0 0 1 52.32 29.32" />
        </g>
        <path
          d="M40.5 23.5L22.6 29.7L30.9 33.1L34.3 41.4Z"
          className="fill-[var(--fg-primary)] stroke-[var(--fg-primary)]"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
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

export const Header = memo(function Header({
  cut,
  onChangeRegion,
  themeMode,
  onToggleTheme,
  onOpenSettings,
}: {
  cut: string
  onChangeRegion: (cut: string) => void
  themeMode: ThemeMode
  onToggleTheme: (e: MouseEvent<HTMLButtonElement>) => void
  onOpenSettings: () => void
}) {
  const isCN = cut === CN
  const isIntl = cut === INTL
  const isSnapshot = !isCN && !isIntl && cut !== ''
  const isDark = themeMode === 'dark'

  const regionValue: 'cn' | 'intl' | 'jp' = isCN ? 'cn' : isIntl ? 'intl' : 'jp'

  const regionOptions: SegmentedOption<'cn' | 'intl' | 'jp'>[] = [
    { value: 'cn', label: '国服 CN1.60', shortLabel: '国服' },
    { value: 'intl', label: '国际服', shortLabel: '国际' },
    {
      value: 'jp',
      label: isSnapshot ? `日服 ${cut.slice(4, 6)}.${cut.slice(6)}` : '日服',
      shortLabel: isSnapshot ? `${cut.slice(4, 6)}.${cut.slice(6)}` : '日服',
    },
  ]

  return (
    <header className="sticky top-0 z-30 bg-[var(--bg-surface)]/95 sm:bg-[var(--bg-surface)]/90 sm:backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between gap-2 px-4 sm:px-6">
        <BrandLogo />

        <div className="flex items-center gap-1.5 sm:gap-2">
          <SegmentedControl
            layoutId="header-region-pill"
            ariaLabel="切换曲库版本"
            size="sm"
            value={regionValue}
            options={regionOptions}
            onChange={(next) => onChangeRegion(next === 'cn' ? CN : next === 'intl' ? INTL : '')}
          />

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? '切换为日间模式' : '切换为夜间模式'}
            title={isDark ? '切换为日间模式' : '切换为夜间模式'}
            className="relative inline-flex size-8.5 items-center justify-center rounded-lg text-[var(--fg-secondary)] transition-[background-color,color,transform] duration-150 hover:bg-[var(--bg-subtle)] hover:text-[var(--fg-primary)] active:scale-95"
          >
            <Sun
              size={16}
              strokeWidth={2}
              className={`absolute transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isDark ? 'scale-100 rotate-0 opacity-100' : 'scale-50 -rotate-90 opacity-0'
              }`}
            />
            <Moon
              size={16}
              strokeWidth={2}
              className={`absolute transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isDark ? 'scale-50 rotate-90 opacity-0' : 'scale-100 rotate-0 opacity-100'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="导航设置"
            title="导航设置"
            className="inline-flex size-8.5 items-center justify-center rounded-lg text-[var(--fg-secondary)] transition-[background-color,color,transform] duration-150 hover:bg-[var(--bg-subtle)] hover:text-[var(--fg-primary)] active:scale-95"
          >
            <Settings2 size={16} strokeWidth={2} />
          </button>
        </div>
      </div>
    </header>
  )
})
