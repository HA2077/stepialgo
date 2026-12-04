import { useEffect, useMemo, useRef, useState } from 'react'

export interface PseudocodePanelProps {
  sourceCode?: string
  pseudocode?: string[]
  pseudoLine?: number
  pyPath?: string
}

type Mode = 'source' | 'pseudocode'
type TokenKind = 'plain' | 'comment' | 'string' | 'keyword' | 'number' | 'builtin' | 'def' | 'self'

interface Token {
  text: string
  kind: TokenKind
}

const KEYWORDS = new Set([
  'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue',
  'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global',
  'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass',
  'raise', 'return', 'try', 'while', 'with', 'yield',
])

const BUILTINS = new Set([
  'abs', 'all', 'any', 'bool', 'dict', 'enumerate', 'float', 'int', 'len',
  'list', 'max', 'min', 'None', 'range', 'reversed', 'round', 'set', 'sorted',
  'str', 'sum', 'True', 'False', 'tuple', 'zip', 'print',
])

const TOKEN_PATTERN =
  /(#[^\n]*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+)|([^\s\w])/g

const TOKEN_CLASS: Record<TokenKind, string> = {
  plain: '',
  comment: 'text-stone-400 italic dark:text-stone-600',
  string: 'text-amber-600 dark:text-amber-300',
  keyword: 'text-violet-600 dark:text-violet-300',
  number: 'text-sky-600 dark:text-sky-300',
  builtin: 'text-teal-600 dark:text-teal-300',
  def: 'text-emerald-700 font-medium dark:text-emerald-300',
  self: 'text-rose-600 dark:text-rose-300',
}

function tokenize(line: string): Token[] {
  const tokens: Token[] = []
  let last = 0

  for (const match of line.matchAll(TOKEN_PATTERN)) {
    const start = match.index ?? 0
    if (start > last) tokens.push({ text: line.slice(last, start), kind: 'plain' })

    const [text, comment, string, number, word] = match
    if (comment !== undefined) tokens.push({ text, kind: 'comment' })
    else if (string !== undefined) tokens.push({ text, kind: 'string' })
    else if (number !== undefined) tokens.push({ text, kind: 'number' })
    else if (word !== undefined) {
      const prev = tokens[tokens.length - 1]
      if (prev?.text === 'def' && prev.kind === 'keyword') tokens.push({ text, kind: 'def' })
      else if (KEYWORDS.has(text)) tokens.push({ text, kind: 'keyword' })
      else if (BUILTINS.has(text)) tokens.push({ text, kind: 'builtin' })
      else if (text === 'self') tokens.push({ text, kind: 'self' })
      else tokens.push({ text, kind: 'plain' })
    } else tokens.push({ text, kind: 'plain' })

    last = start + text.length
  }

  if (last < line.length) tokens.push({ text: line.slice(last), kind: 'plain' })
  return tokens
}

function CodeLine({ tokens }: { tokens: Token[] }) {
  if (tokens.length === 0) return <>{'\u00a0'}</>

  return (
    <>
      {tokens.map((token, index) =>
        token.kind === 'plain' ? (
          <span key={index}>{token.text}</span>
        ) : (
          <span key={index} className={TOKEN_CLASS[token.kind]}>
            {token.text}
          </span>
        ),
      )}
    </>
  )
}

export function PseudocodePanel({
  sourceCode,
  pseudocode,
  pseudoLine,
  pyPath,
}: PseudocodePanelProps) {
  const hasSource = Boolean(sourceCode?.trim())
  const hasPseudocode = Boolean(pseudocode?.length)
  const [mode, setMode] = useState<Mode>(hasSource ? 'source' : 'pseudocode')
  const activeRef = useRef<HTMLLIElement>(null)
  const scrollRef = useRef<HTMLOListElement>(null)

  const lines = useMemo(
    () => (sourceCode ?? '').replace(/\r\n/g, '\n').split('\n'),
    [sourceCode],
  )
  const tokenLines = useMemo(() => lines.map(tokenize), [lines])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- the mode follows source that arrives from the worker
    if (!hasSource) setMode('pseudocode')
    else if (!hasPseudocode) setMode('source')
  }, [hasSource, hasPseudocode])

  useEffect(() => {
    activeRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
  }, [pseudoLine, mode])

  const active = typeof pseudoLine === 'number' ? pseudoLine : -1
  const total = lines.length || 1

  const toggle = (item: Mode, disabled: boolean, selected: boolean) => (
    <button
      key={item}
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={() => setMode(item)}
      className={`relative rounded-md px-2.5 py-1 text-[11px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-35 ${
        selected
          ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-800 dark:text-stone-50'
          : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
      }`}
    >
      {item === 'source' ? 'Source' : 'Pseudocode'}
      {selected ? (
        <span
          aria-hidden="true"
          className="absolute inset-x-1.5 -bottom-px h-0.5 rounded-full bg-emerald-500"
        />
      ) : null}
    </button>
  )

  return (
    <section
      aria-label="Pseudocode"
      className="relative flex min-w-0 shrink-0 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
    >
      <header className="flex flex-wrap items-center gap-2 border-b border-stone-200 px-3 py-2 dark:border-stone-800">
        <div
          role="group"
          aria-label="Panel mode"
          className="flex items-center gap-0.5 rounded-lg bg-stone-100 p-0.5 dark:bg-stone-950/60"
        >
          {toggle('source', !hasSource, mode === 'source')}
          {toggle('pseudocode', !hasPseudocode, mode === 'pseudocode')}
        </div>

        <div className="ms-auto flex items-center gap-2 font-mono text-[10px] text-stone-400 dark:text-stone-500">
          {mode === 'source' && pyPath ? (
            <span className="max-w-[140px] truncate" title={pyPath}>
              {pyPath.split('/').pop()}
            </span>
          ) : null}
          {mode === 'source' && active > 0 ? (
            <span className="rounded bg-emerald-100 px-1.5 py-0.5 tabular-nums text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              L{active} / {total}
            </span>
          ) : null}
        </div>
      </header>

      {/* trace position strip */}
      {mode === 'source' && active > 0 ? (
        <div
          aria-hidden="true"
          className="relative h-1 bg-stone-100 dark:bg-stone-950/60"
        >
          <span
            className="absolute inset-y-0 w-1 rounded-full bg-emerald-500 shadow-[0_0_8px_rgb(16_185_129_/_0.8)] transition-[left] duration-200 ease-out"
            style={{ left: `${Math.min(100, (active / total) * 100)}%` }}
          />
        </div>
      ) : null}

      {mode === 'source' ? (
        <ol
          ref={scrollRef}
          aria-label="Python source"
          className="relative max-h-[min(36vh,280px)] min-w-0 overflow-auto py-1.5 font-mono text-[11px] leading-[1.65] [scrollbar-width:thin]"
        >
          {lines.map((line, index) => {
            const n = index + 1
            const isActive = active === n
            const indent = line.search(/\S/)

            return (
              <li
                key={n}
                ref={isActive ? activeRef : undefined}
                aria-current={isActive ? 'step' : undefined}
                data-line={n}
                data-active={isActive ? 'true' : undefined}
                className={`group relative flex gap-3 whitespace-pre px-3 transition-colors duration-150 ${
                  isActive
                    ? 'bg-emerald-50 text-stone-900 dark:bg-emerald-500/10 dark:text-stone-50'
                    : 'text-stone-700 hover:bg-stone-50 dark:text-stone-300 dark:hover:bg-stone-800/40'
                }`}
              >
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 start-0 w-[2px] bg-emerald-500 shadow-[0_0_6px_rgb(16_185_129_/_0.9)]"
                  />
                ) : null}
                <span
                  aria-hidden="true"
                  className={`w-6 shrink-0 select-none text-end tabular-nums transition-colors ${
                    isActive
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-stone-300 dark:text-stone-700'
                  }`}
                >
                  {n}
                </span>
                <code className={`min-w-0 ${indent > 0 ? 'border-s border-stone-200 dark:border-stone-800 ps-2' : ''}`}>
                  <CodeLine tokens={tokenLines[index]} />
                </code>
              </li>
            )
          })}
        </ol>
      ) : (
        <ol
          aria-label="Lecture pseudocode"
          className="max-h-[min(36vh,280px)] min-w-0 overflow-auto py-2 font-mono text-[11px] leading-[1.8] [counter-reset:pseudo]"
        >
          {(pseudocode ?? []).map((line, index) => (
            <li
              key={index}
              className="group flex gap-3 whitespace-pre px-3 text-stone-700 transition-colors hover:bg-stone-50 dark:text-stone-300 dark:hover:bg-stone-800/40"
            >
              <span
                aria-hidden="true"
                className="w-3 shrink-0 select-none text-end font-mono text-[9px] text-stone-300 group-hover:text-emerald-500 dark:text-stone-700"
              >
                ›
              </span>
              <code>{line}</code>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
