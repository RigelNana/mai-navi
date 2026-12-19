import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { Button } from './ui/button'

type State = { error: Error | null }

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Captured in state for recovery UI
  }

  resetCache = () => {
    try {
      const keys = Object.keys(localStorage).filter(
        (k) => k.startsWith('mainavi.') || k.startsWith('maigo1.'),
      )
      for (const k of keys) localStorage.removeItem(k)
    } catch {}
    window.location.reload()
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--bg-canvas)] p-6">
        <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center shadow-[var(--shadow-dialog)]">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-[var(--rose-soft)] text-[var(--rose)]">
            <AlertTriangle size={22} />
          </div>
          <h1 className="text-base font-semibold text-[var(--fg-primary)]">页面遇到异常</h1>
          <p className="mt-2 text-sm text-[var(--fg-secondary)]">
            可能是本地保存的数据与当前版本不兼容。你可以重置缓存并重新加载。
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Button variant="outline" onClick={() => window.location.reload()}>
              重新加载
            </Button>
            <Button onClick={this.resetCache}>
              <RotateCcw size={15} />
              重置缓存并恢复
            </Button>
          </div>
        </div>
      </div>
    )
  }
}
