import { useState } from 'react'
import { ChevronDown, ExternalLink, RefreshCw, RotateCcw } from 'lucide-react'
import { cuts, editions, type Rules } from '@/model'
import { CN, INTL } from '@/profiles'
import type { AliasState } from '@/lib/aliases'
import { DEFAULT_RULES, useCatalog } from '@/lib/catalog'
import { cn } from '@/lib/utils'
import { ModalDialog } from './ui/dialog'
import { SmoothCollapse } from './ui/collapse'
import { Switch } from './ui/switch'
import { SelectField, type SelectOption } from './ui/select'
import { Button } from './ui/button'

function SettingRow({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string
  desc?: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <label className="flex items-center justify-between gap-4 py-3 select-none">
      <div className="min-w-0">
        <div className="text-sm font-medium text-[var(--fg-primary)]">{label}</div>
        {desc && <div className="mt-0.5 text-xs leading-relaxed text-[var(--fg-muted)]">{desc}</div>}
      </div>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
    </label>
  )
}

export function SettingsModal({
  open,
  rules,
  onlineJackets,
  routeFull,
  aliasState,
  isRefreshingAliases,
  onRefreshAliases,
  onChangeRules,
  onToggleOnlineJackets,
  onToggleRouteFull,
  onResetDefaults,
  onClose,
}: {
  open: boolean
  rules: Rules
  onlineJackets: boolean
  routeFull: boolean
  aliasState?: AliasState
  isRefreshingAliases: boolean
  onRefreshAliases: () => void
  onChangeRules: (next: Rules) => void
  onToggleOnlineJackets: (next: boolean) => void
  onToggleRouteFull: (next: boolean) => void
  onResetDefaults: () => void
  onClose: () => void
}) {
  const { catalog } = useCatalog()
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const isCN = rules.cut === CN

  const directionOptions: SelectOption[] = [
    { value: 'auto', label: `自动（${isCN ? '旧→新' : '新→旧'}）` },
    { value: 'old', label: '旧版本 → 新版本' },
    { value: 'new', label: '新版本 → 旧版本' },
  ]

  const snapshotOptions: SelectOption[] = [
    { value: CN, label: '国服 CN1.60（推荐）' },
    { value: INTL, label: '国际服（INTL）' },
    { value: 'full', label: '日服（完整曲库）' },
    ...cuts.slice(0, 3).map((c, idx) => ({
      value: c,
      label: `${editions[idx]} 快照`,
    })),
  ]

  const patch = (partial: Partial<Rules>) => onChangeRules({ ...rules, ...partial })

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="导航设置"
      maxWidth="max-w-[460px]"
      bodyClassName="px-5 py-3"
      footer={
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-secondary)] transition-colors hover:text-[var(--fg-primary)]"
          >
            <RotateCcw size={13} />
            恢复默认
          </button>
          <Button size="md" onClick={onClose}>
            完成
          </Button>
        </div>
      }
    >
      <div className="divide-y divide-[var(--border-subtle)]">
        <div className="pb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fg-muted)]">
          路线策略
        </div>
        <SettingRow
          label="允许切换分类与排序"
          desc="关闭后仅在当前分类和排序内查找路线"
          checked={rules.menu}
          onChange={(menu) => patch({ menu })}
        />
        <SettingRow
          label="允许调整难度"
          checked={rules.diff}
          onChange={(diff) => patch({ diff })}
        />
        <SettingRow
          label="允许切换 DX / STD 谱型"
          checked={rules.type}
          onChange={(type) => patch({ type })}
        />
        <SettingRow
          label="菜单包含 Rank 分类"
          desc="计算跨过 Rank 栏位所需的按键数"
          checked={rules.rank}
          onChange={(rank) => patch({ rank })}
        />
        <SettingRow
          label="进出等级分类时重置为 MASTER"
          desc="与实机默认行为一致，关闭则尝试保留当前难度"
          checked={rules.reset}
          onChange={(reset) => patch({ reset })}
        />
      </div>

      <div className="mt-4 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-4">
        <div className="pb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fg-muted)]">
          曲库与显示
        </div>
        <div className="flex items-center justify-between gap-4 py-3">
          <div className="min-w-0">
            <div className="text-sm font-medium text-[var(--fg-primary)]">版本分类方向</div>
            <div className="mt-0.5 text-xs text-[var(--fg-muted)]">
              当前生效：{catalog.oldFirst ? '旧版本 → 新版本' : '新版本 → 旧版本'}
            </div>
          </div>
          <SelectField
            ariaLabel="版本分类方向"
            compact
            value={rules.direction ?? 'auto'}
            options={directionOptions}
            onChange={(v) => patch({ direction: v as 'auto' | 'old' | 'new' })}
            className="w-[152px] shrink-0"
          />
        </div>

        {isCN && (
          <SettingRow
            label="隐藏需解锁谱面"
            desc="过滤国服默认未解锁的谱面"
            checked={Boolean(rules.hideLocked)}
            onChange={(hideLocked) => patch({ hideLocked })}
          />
        )}

        <SettingRow
          label="路线完整显示"
          desc="展示完整难度全称、定数与前后曲目信息，谱型与难度分行排布"
          checked={routeFull}
          onChange={onToggleRouteFull}
        />

        <SettingRow
          label="加载在线曲绘"
          desc="优先使用国内镜像源，关闭后仅显示轻量占位图标"
          checked={onlineJackets}
          onChange={onToggleOnlineJackets}
        />

        <div className="flex items-center justify-between gap-4 py-3">
          <div className="min-w-0">
            <div className="text-sm font-medium text-[var(--fg-primary)]">社区别名库</div>
            <div className="tnum mt-0.5 text-xs text-[var(--fg-muted)]">
              {aliasState && aliasState.songCount > 0
                ? `已同步 ${aliasState.songCount.toLocaleString()} 首 · ${aliasState.aliasCount.toLocaleString()} 条（${aliasState.sources.join(' / ') || '离线缓存'}）`
                : isRefreshingAliases
                  ? '正在从落雪与柚子厨拉取社区别名…'
                  : '未获取到在线别名，仅使用曲名与假名搜索'}
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            disabled={isRefreshingAliases}
            onClick={onRefreshAliases}
          >
            <RefreshCw size={13} className={cn(isRefreshingAliases && 'animate-spin')} />
            <span>{isRefreshingAliases ? '更新中' : '刷新'}</span>
          </Button>
        </div>
      </div>

      <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
        <button
          type="button"
          onClick={() => setAdvancedOpen((v) => !v)}
          aria-expanded={advancedOpen}
          className="flex w-full items-center justify-between rounded-lg py-1.5 text-xs font-medium text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
        >
          <span>高级选项与数据来源</span>
          <ChevronDown
            size={15}
            className={cn('transition-transform duration-200', advancedOpen && 'rotate-180')}
          />
        </button>

        <SmoothCollapse open={advancedOpen}>
          <div className="mt-2 space-y-3 rounded-xl bg-[var(--bg-subtle)]/65 p-3.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-[var(--fg-primary)]">指定曲库快照</span>
                <SelectField
                  ariaLabel="指定曲库快照版本"
                  compact
                  value={rules.cut === '' ? 'full' : rules.cut}
                  options={snapshotOptions}
                  onChange={(v) =>
                    onChangeRules({
                      ...rules,
                      cut: v === 'full' ? '' : v,
                      direction: 'auto',
                    })
                  }
                  className="w-[168px]"
                />
              </div>

              {isCN && (
                <label className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-[var(--fg-secondary)]">包含额外曲目 Burn My Soul</span>
                  <Switch
                    aria-label="包含额外曲目 Burn My Soul"
                    checked={Boolean(rules.burn)}
                    onCheckedChange={(burn) => patch({ burn })}
                  />
                </label>
              )}

              <div className="border-t border-[var(--border-subtle)] pt-2.5 leading-relaxed text-[var(--fg-muted)]">
                <p>
                  曲库数据整理自落雪（LXNS）、水鱼（Diving-Fish）、Zetaraku arcade-songs 与 OTOGE DB，社区别名实时拉取自落雪与柚子厨公开接口；最短路径在浏览器本地 Web Worker 计算，不上传个人数据。
                </p>
                <div className="mt-2 flex flex-wrap gap-3">
                  <a
                    href="https://maimai.lxns.net"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--accent-fg)] hover:underline"
                  >
                    落雪查分器 <ExternalLink size={11} />
                  </a>
                  <a
                    href="https://github.com/zvuc/otoge-db/tree/main/maimai"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--accent-fg)] hover:underline"
                  >
                    OTOGE DB <ExternalLink size={11} />
                  </a>
                </div>
            </div>
          </div>
        </SmoothCollapse>
      </div>
    </ModalDialog>
  )
}

export { DEFAULT_RULES }
