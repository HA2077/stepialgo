import type { PyodideStatus } from '../core/pyRunner'
import { usePyodideStatus } from '../core/pyRunner'

export type AppView = 'visualizer' | 'race'

interface NavbarProps {
  view: AppView
  onViewChange: (view: AppView) => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
}
const VIEWS: { id: AppView; label: string; icon: 'frame' | 'race' }[] = [
  { id: 'visualizer', label: 'Visualizer', icon: 'frame' },
  { id: 'race', label: 'Race Mode', icon: 'race' },
]

const STATUS_COPY: Record<PyodideStatus, { label: string; dot: string }> = {
  loading: {
    label: 'Python loading',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  ready: {
    label: 'Python ready',
    dot: 'bg-green-500 dark:bg-green-400',
  },
  error: {
    label: 'Python unavailable',
    dot: 'bg-red-500 dark:bg-red-400',
  },
}

function ThemeIcon({ theme }: { theme: 'light' | 'dark' }) {
  return theme === 'dark' ? (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      className="h-5 w-5"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ) : (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      className="h-5 w-5"
    >
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
    </svg>
  )
}

function BrandMark() {
  return (
    <span className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 font-semibold text-white shadow-sm shadow-blue-600/40 ring-1 ring-inset ring-white/20 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105">
      <span aria-hidden="true" className="absolute inset-0 rounded-lg bg-blue-500 opacity-60 transition-opacity duration-300 group-hover:opacity-20" />
      <span className="relative text-lg">π</span>
    </span>
  )
}

export function Navbar({
  view,
  onViewChange,
  theme,
  onToggleTheme,
}: NavbarProps) {
  const status = usePyodideStatus()
  const statusCopy = STATUS_COPY[status]

  return (
    <header className="sticky top-0 z-30 border-b border-slate-300/70 bg-white/85 backdrop-blur-md dark:border-blue-500/15 dark:bg-slate-950/60 dark:shadow-[0_1px_0_rgba(59,130,246,0.15)]">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <a
          href="#workspace"
          className="group flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          <BrandMark />
          <span className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            SteπAlgo
          </span>
        </a>

        <nav
          aria-label="View"
          className="relative mx-auto flex items-center gap-1 rounded-xl bg-slate-100/90 p-1 dark:bg-slate-800/70"
        >
          {VIEWS.map((item) => {
            const selected = item.id === view
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onViewChange(item.id)}
                className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 active:scale-[0.98] dark:focus-visible:ring-offset-slate-800 ${
                  selected
                    ? 'bg-white text-blue-700 shadow-sm ring-1 ring-black/5 dark:bg-slate-950 dark:text-blue-300 dark:shadow-[0_0_18px_rgba(59,130,246,0.35)] dark:ring-blue-500/40'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.icon === 'frame' ? (
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" className="h-3.5 w-3.5">
                    <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
                    <path d="M8 12h3l2-3 2 6 1.5-3H20" />
                  </svg>
                ) : (
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                    <path d="M8 5v14l4-4h5l3-3V5H8Z" />
                    <path d="M3 9v13l4-3" />
                  </svg>
                )}
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-white/70 px-2.5 py-1 text-xs font-medium text-slate-600 sm:inline-flex dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
            <span className="relative flex h-1.5 w-1.5">
              {status === 'ready' ? (
                <span className="absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75 motion-safe:animate-ping dark:bg-green-400" />
              ) : null}
              <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${statusCopy.dot}`} />
            </span>
            {statusCopy.label}
          </span>

          <button
            type="button"
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            onClick={onToggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-all duration-200 hover:text-slate-900 hover:shadow-sm active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-slate-100 dark:focus-visible:ring-offset-slate-950"
          >
            <ThemeIcon theme={theme} />
          </button>
        </div>
      </div>
    </header>
  )
}
