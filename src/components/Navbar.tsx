import type { PyodideStatus } from '../core/pyRunner'
import { usePyodideStatus } from '../core/pyRunner'

export type AppView = 'home' | 'visualizer' | 'race'

interface NavbarProps {
  view: AppView
  onViewChange: (view: AppView) => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
}

const VIEWS: { id: AppView; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'visualizer', label: 'Visualizer' },
  { id: 'race', label: 'Race Mode' },
]

const STATUS_COPY: Record<PyodideStatus, { label: string; dot: string }> = {
  loading: {
    label: 'Python loading',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  ready: {
    label: 'Python ready',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
  },
  error: {
    label: 'Python unavailable',
    dot: 'bg-rose-600 dark:bg-rose-400',
  },
}

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-100 dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-stone-950'

function ThemeIcon({ theme }: { theme: 'light' | 'dark' }) {
  return theme === 'dark' ? (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      className="h-4 w-4"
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
      strokeWidth="1.7"
      strokeLinecap="round"
      className="h-4 w-4"
    >
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
    </svg>
  )
}

function BrandMark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="h-8 w-8">
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="7.5"
        strokeWidth="1"
        className="fill-white stroke-stone-200 dark:fill-stone-900 dark:stroke-stone-700"
      />
      <g className="fill-emerald-700 dark:fill-emerald-400">
        <path d="M6 8h21v4H6z" />
        <path d="M9.5 12h4v7h-4z" />
        <path d="M15 12h4v11h-4z" />
        <path d="M20.5 12h4v16h-4z" />
      </g>
    </svg>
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
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-stone-100/90 backdrop-blur-md dark:border-stone-800 dark:bg-stone-950/90">
      <div className="relative mx-auto flex h-14 w-full max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-6 lg:px-8">
        <a
          href="#workspace"
          className={`relative z-10 flex shrink-0 items-center gap-2.5 rounded-md ${focusRing}`}
        >
          <BrandMark />
          <span className="text-[15px] font-semibold tracking-tight text-stone-900 dark:text-stone-100">
            Ste<span className="text-emerald-700 dark:text-emerald-300">π</span>Algo
          </span>
        </a>

        <nav
          aria-label="View"
          className="absolute left-1/2 flex -translate-x-1/2 items-center gap-3 sm:gap-4"
        >
          {VIEWS.map((item) => {
            const selected = item.id === view
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onViewChange(item.id)}
                className={`inline-flex items-center gap-1.5 border-b-2 pb-0.5 pt-1 text-xs font-medium transition-colors duration-150 sm:text-sm ${focusRing} ${
                  selected
                    ? 'border-emerald-700 text-stone-950 dark:border-emerald-400 dark:text-stone-50'
                    : 'border-transparent text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                {item.label}
                {item.id === 'race' ? (
                  <span
                    aria-hidden="true"
                    className="rounded border border-amber-500/60 bg-amber-50 px-1 py-0.5 font-mono text-[8px] uppercase leading-none tracking-[0.12em] text-amber-700 dark:border-amber-400/50 dark:bg-amber-400/10 dark:text-amber-300"
                  >
                    Beta
                  </span>
                ) : null}
              </button>
            )
          })}
        </nav>

        <div className="relative z-10 ml-auto flex items-center gap-3">
          <span
            role="status"
            aria-live="polite"
            className="hidden items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500 sm:inline-flex dark:text-stone-400"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusCopy.dot}`} />
            {statusCopy.label}
          </span>

          <button
            type="button"
            aria-label={
              theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            onClick={onToggleTheme}
            className={`flex h-8 w-8 items-center justify-center rounded-md text-stone-500 transition-colors duration-150 hover:bg-stone-200/70 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100 ${focusRing}`}
          >
            <ThemeIcon theme={theme} />
          </button>
        </div>
      </div>
    </header>
  )
}
