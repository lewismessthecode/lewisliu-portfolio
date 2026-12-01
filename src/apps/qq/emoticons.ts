import { createElement, type ReactNode } from 'react'
import { Painter } from '../../os/icons/painter'
import { gridToDataUri } from '../../os/icons/pixel'
import { QQ_EMOTICONS } from '../../lib/qq-bot'

/** Original pixel emoticons in the classic round-yellow-face style. */
const DRAW: Record<string, (p: Painter) => void> = {
  '[微笑]': (p) => {
    face(p)
    eyes(p)
    smile(p)
  },
  '[偷笑]': (p) => {
    face(p)
    p.rect(9, 12, 5, 2, 'k')
    p.rect(19, 12, 5, 2, 'k')
    p.rect(10, 19, 12, 5, { fill: 'r', outline: 'k' })
    p.rect(8, 21, 6, 5, { fill: 'x', outline: 'k' })
  },
  '[酷]': (p) => {
    face(p)
    p.rect(5, 10, 22, 2, 'k')
    p.rect(7, 10, 8, 6, 'k')
    p.rect(17, 10, 8, 6, 'k')
    smile(p)
  },
  '[赞]': (p) => {
    p.rect(6, 14, 6, 14, { fill: 'u', outline: 'k' })
    p.poly([[12, 14], [16, 4], [20, 6], [18, 13], [27, 13], [27, 28], [12, 28]], { fill: 'x', outline: 'k' })
  },
  '[咖啡]': (p) => {
    p.rect(6, 12, 16, 16, { fill: 'w', outline: 'k', sh: 's' })
    p.rect(7, 13, 14, 3, 'B')
    p.circle(24, 19, 4, { fill: '.', outline: 'k' })
    p.line(10, 3, 12, 9, 'd')
    p.line(16, 3, 14, 9, 'd')
  },
  '[握手]': (p) => {
    p.poly([[2, 12], [14, 10], [24, 16], [18, 24], [2, 22]], { fill: 'x', outline: 'k' })
    p.poly([[30, 12], [18, 10], [10, 18], [16, 26], [30, 22]], { fill: 'y', outline: 'k' })
  },
  '[爱心]': (p) => {
    p.circle(11, 12, 7, 'r')
    p.circle(21, 12, 7, 'r')
    p.poly([[4, 14], [28, 14], [16, 28]], 'r')
    p.rect(8, 8, 3, 3, 'w')
  },
  '[思考]': (p) => {
    face(p)
    p.rect(9, 11, 4, 3, 'k')
    p.rect(19, 11, 4, 3, 'k')
    p.rect(12, 22, 8, 2, 'k')
    p.circle(26, 26, 4, { fill: 'x', outline: 'k' })
  },
}

function face(p: Painter) {
  p.circle(16, 16, 14, { fill: 'y', outline: 'o', hi: 'h' })
}
function eyes(p: Painter) {
  p.rect(10, 10, 3, 5, 'k')
  p.rect(19, 10, 3, 5, 'k')
}
function smile(p: Painter) {
  p.rect(10, 22, 12, 2, 'k')
  p.rect(8, 20, 2, 2, 'k')
  p.rect(22, 20, 2, 2, 'k')
}

const cache = new Map<string, string>()
export function emoticonSrc(code: string): string {
  let uri = cache.get(code)
  if (!uri) {
    const p = new Painter(24)
    ;(DRAW[code] ?? DRAW['[微笑]'])(p)
    uri = gridToDataUri(p.rows())
    cache.set(code, uri)
  }
  return uri
}

export const EMOTICONS = QQ_EMOTICONS.map((e) => e.code)

/** Text → nodes with emoticon images (also maps legacy emoji glyphs back to codes). */
export function renderMessage(text: string): ReactNode[] {
  let normalized = text
  for (const e of QQ_EMOTICONS) normalized = normalized.split(e.glyph).join(e.code)
  const parts = normalized.split(/(\[[^\]]{1,4}\])/g)
  return parts.map((part, i) =>
    DRAW[part]
      ? createElement('img', { key: i, src: emoticonSrc(part), width: 24, height: 24, alt: part, className: 'qq-emo' })
      : part,
  )
}
