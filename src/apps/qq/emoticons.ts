import { createElement, type ReactNode } from 'react'
import { QQ_FACES, faceSrc, splitFaces } from '../../lib/qq-face'

/** Classic QQ 2008 faces (the real 105 animated gifs). */
export const EMOTICONS = QQ_FACES.map((name) => name)

export function emoticonSrc(code: string): string {
  const index = QQ_FACES.indexOf(code as (typeof QQ_FACES)[number])
  return faceSrc(index < 0 ? 0 : index)
}

/** Text → nodes, turning /微笑 and [微笑] into the classic face images. */
export function renderMessage(text: string): ReactNode[] {
  return splitFaces(text).map((part, i) =>
    'face' in part
      ? createElement('img', { key: i, src: faceSrc(part.face), width: 24, height: 24, alt: QQ_FACES[part.face], className: 'qq-emo' })
      : part.text,
  )
}
