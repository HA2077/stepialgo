import type { AlgorithmCategory } from '../core/types'
import type { CategoryGlyphName } from './CategoryIcon'

const GLYPHS: Record<AlgorithmCategory, CategoryGlyphName> = {
  sorting: 'bars',
  searching: 'target',
  graph: 'network',
  backtracking: 'board',
  esoteric: 'spark',
}

export function categoryGlyph(category: AlgorithmCategory): CategoryGlyphName {
  return GLYPHS[category]
}
