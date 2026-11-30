export type CategoryGlyphName =
  | 'bars'
  | 'target'
  | 'network'
  | 'board'
  | 'spark'

interface GlyphProps {
  glyph: CategoryGlyphName
  className?: string
}

export function CategoryGlyphIcon({ glyph, className }: GlyphProps) {
  return (
    <svg
      data-glyph={glyph}
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {glyph === 'bars' ? (
        <>
          <path d="M5 19V13" />
          <path d="M10 19V8" />
          <path d="M15 19V11" />
          <path d="M20 19V5" />
        </>
      ) : null}
      {glyph === 'target' ? (
        <>
          <circle cx="11" cy="11" r="6" />
          <path d="m20 20-4.5-4.5" />
          <path d="M11 8v3l2 2" />
        </>
      ) : null}
      {glyph === 'network' ? (
        <>
          <circle cx="5.5" cy="6" r="2" />
          <circle cx="18.5" cy="8.5" r="2" />
          <circle cx="9" cy="18" r="2" />
          <path d="m7.3 6.6 9.2 1.5M7 7.7l1.4 8.4M18 10.3l-7.2 6.2" />
        </>
      ) : null}
      {glyph === 'board' ? (
        <>
          <rect x="3.5" y="3.5" width="17" height="17" rx="2.5" />
          <path d="M3.5 12h17M12 3.5v17" />
          <circle cx="7.75" cy="7.75" r="1.35" fill="currentColor" stroke="none" />
          <circle cx="16.25" cy="16.25" r="1.35" fill="currentColor" stroke="none" />
        </>
      ) : null}
      {glyph === 'spark' ? (
        <>
          <path d="M12 3.5 13.9 9.4 20 11l-6.1 1.6L12 18.5l-1.9-5.9L4 11l6.1-1.6Z" />
          <path d="M18.5 17.5v3M17 19h3" />
        </>
      ) : null}
    </svg>
  )
}
