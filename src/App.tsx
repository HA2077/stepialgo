import { useEffect, useState } from 'react'
import { Navbar } from './components/Navbar'
import type { AppView } from './components/Navbar'
import { VisualizerPage } from './components/VisualizerPage'
import type { AlgorithmCategory } from './core/types'
import { getAlgorithmsByCategory } from './data/registry'

const THEME_KEY = 'stepialgo-theme'

function initialTheme(): 'light' | 'dark' {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(initialTheme)
  const [view, setView] = useState<AppView>('visualizer')
  const [category, setCategory] = useState<AlgorithmCategory>('sorting')
  const [algorithmId, setAlgorithmId] = useState('bubble-sort')

  function changeCategory(nextCategory: AlgorithmCategory) {
    setCategory(nextCategory)
    const nextAlgorithms = getAlgorithmsByCategory(nextCategory)
    if (nextAlgorithms.some((algorithm) => algorithm.id === algorithmId)) return
    const first = nextAlgorithms[0]
    setAlgorithmId(first ? first.id : '')
  }

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // Private modes can reject storage; the in-memory choice still applies.
    }
  }, [theme])

  return (
    <div className="relative flex min-h-screen flex-col bg-slate-200/70 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-blue-200/50 to-transparent dark:from-blue-950/30"
      />

      <Navbar
        view={view}
        onViewChange={setView}
        theme={theme}
        onToggleTheme={() =>
          setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
        }
      />

      <main
        id="workspace"
        className="relative z-10 mx-auto w-full max-w-[1360px] flex-1 px-3 py-4 sm:px-5 lg:px-6"
      >
        {view === 'visualizer' ? (
          <div className="motion-safe:animate-rise">
            <VisualizerPage
              category={category}
              onCategoryChange={changeCategory}
              algorithmId={algorithmId}
              onAlgorithmChange={setAlgorithmId}
            />
          </div>
        ) : (
          <section
            aria-label="Race Mode workspace"
            className="motion-safe:animate-rise grid gap-4 md:grid-cols-2"
          >
            {['Algorithm A', 'Algorithm B'].map((label, index) => (
              <div
                key={label}
                className="flex min-h-[520px] flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                style={{ animationDelay: `${index * 60}ms` }}
              >
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {label}
                </h2>
                <div className="mt-3 flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-300 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  Pick two algorithms from the same category to compare them.
                </div>
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  )
}

export default App
