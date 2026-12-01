import { gridToDataUri } from './pixel'

/** Caption-button and scrollbar glyphs, exposed as CSS custom properties (rendered into a <style> at SSR). */
const glyphs = {
  'g-close': ['kk....kk', '.kk..kk.', '..kkkk..', '...kk...', '..kkkk..', '.kk..kk.', 'kk....kk'],
  'g-min': ['......', '......', '......', '......', '......', '......', '......', 'kkkkkk', 'kkkkkk'],
  'g-max': ['kkkkkkkkk', 'kkkkkkkkk', 'k.......k', 'k.......k', 'k.......k', 'k.......k', 'k.......k', 'k.......k', 'kkkkkkkkk'],
  'g-max-dis': ['ddddddddd', 'dddddddddw', 'd.......dw', 'd.......dw', 'd.......dw', 'd.......dw', 'd.......dw', 'd.......dw', 'dddddddddw', '.wwwwwwwww'],
  'g-restore': ['..kkkkkk', '..kkkkkk', '..k....k', 'kkkkkk.k', 'kkkkkk.k', 'k....kkk', 'k....k..', 'k....k..', 'kkkkkk..'],
  'g-help': ['..kkkk..', '.kk..kk.', '.kk..kk.', '....kk..', '...kk...', '...kk...', '........', '...kk...', '...kk...'],
  'g-up': ['...k...', '..kkk..', '.kkkkk.', 'kkkkkkk'],
  'g-down': ['kkkkkkk', '.kkkkk.', '..kkk..', '...k...'],
  'g-left': ['...k', '..kk', '.kkk', 'kkkk', '.kkk', '..kk', '...k'],
  'g-right': ['k...', 'kk..', 'kkk.', 'kkkk', 'kkk.', 'kk..', 'k...'],
  'g-lnk': ['wwwwwwwwwww', 'wkkkkkkkkkw', 'wkwwwwwwwkw', 'wkwwkkkkwkw', 'wkwwwwkkwkw', 'wkwwwkwkwkw', 'wkwwkwwkwkw', 'wkwkwwwwwkw', 'wkwwwwwwwkw', 'wkkkkkkkkkw', 'wwwwwwwwwww'],
  'g-flag': ['....rrk...', '..rrrrk...', 'rrrrrrk...', '..rrrrk...', '....rrk...', '......k...', '......k...', '....kkkk..', '..kkkkkkkk', '..kkkkkkkk', '..........'],
  'g-check-m': ['......k', '.....kk', 'k...kkk', 'kk.kkk.', 'kkkkk..', '.kkk...', '..k....'],
} as const

export const glyphCss = `:root{${Object.entries(glyphs)
  .map(([name, rows]) => `--${name}:url("${gridToDataUri(rows)}");`)
  .join('')}}`
