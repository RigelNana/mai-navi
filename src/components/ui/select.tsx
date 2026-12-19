import type { ReactNode } from 'react'
import { Select as SelectPrimitive } from 'radix-ui'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '@/lib/utils'

export type SelectOption = {
  value: string
  label: string
  hint?: string
  disabled?: boolean
}

export function SelectField({
  value,
  options,
  onChange,
  ariaLabel,
  icon,
  compact = false,
  className,
}: {
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  ariaLabel: string
  icon?: ReactNode
  compact?: boolean
  className?: string
}) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={(v) => v !== '' && onChange(v)}>
      <SelectPrimitive.Trigger
        aria-label={ariaLabel}
        className={cn(
          'group inline-flex min-w-0 items-center gap-2 rounded-lg border text-left font-medium transition-[background-color,border-color,color] duration-150 select-none',
          'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-primary)]',
          'hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]/70',
          'data-[state=open]:border-[var(--accent)] data-[state=open]:bg-[var(--bg-surface)]',
          compact ? 'h-8.5 px-2.5 text-xs' : 'h-9.5 px-3 text-[13.5px]',
          className,
        )}
      >
        {icon && <span className="shrink-0 text-[var(--fg-muted)]">{icon}</span>}
        <span className="min-w-0 flex-1 truncate">
          <SelectPrimitive.Value />
        </span>
        <SelectPrimitive.Icon className="shrink-0 text-[var(--fg-muted)] transition-transform duration-150 group-data-[state=open]:rotate-180">
          <ChevronDown size={14} />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="anim-popover z-50 min-w-[var(--radix-select-trigger-width)] max-w-[min(320px,calc(100vw-24px))] origin-top overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-[var(--shadow-popover)]"
        >
          <SelectPrimitive.ScrollUpButton className="flex h-6 items-center justify-center text-[var(--fg-muted)]">
            <ChevronUp size={14} />
          </SelectPrimitive.ScrollUpButton>
          <SelectPrimitive.Viewport className="max-h-[min(320px,var(--radix-select-content-available-height))]">
            {options.map((opt) => (
              <SelectPrimitive.Item
                key={opt.value}
                value={opt.value}
                disabled={opt.disabled}
                className={cn(
                  'relative flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm outline-none select-none transition-colors duration-75',
                  'text-[var(--fg-primary)] data-[highlighted]:bg-[var(--bg-subtle)]',
                  'data-[state=checked]:font-semibold data-[state=checked]:text-[var(--accent-fg)]',
                  'data-[disabled]:pointer-events-none data-[disabled]:opacity-40',
                )}
              >
                <span className="min-w-0 flex-1 truncate">
                  <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                  {opt.hint && (
                    <span className="ml-1.5 text-xs font-normal text-[var(--fg-muted)]">
                      {opt.hint}
                    </span>
                  )}
                </span>
                <SelectPrimitive.ItemIndicator className="shrink-0 text-[var(--accent-fg)]">
                  <Check size={14} strokeWidth={2.5} />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
          <SelectPrimitive.ScrollDownButton className="flex h-6 items-center justify-center text-[var(--fg-muted)]">
            <ChevronDown size={14} />
          </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}
