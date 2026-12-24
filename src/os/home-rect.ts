/** Default Internet Explorer window, sized so a large desktop shows at least two projects. */
export interface HomeRect {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

const MARGIN = 10
const ICON_GUTTER = 96

/**
 * Fit the portfolio browser to the current desktop.
 * Wide screens keep a column of desktop icons; the window then fills the rest of the desk.
 */
export function homeWindowRect(deskWidth: number, deskHeight: number): HomeRect {
  const width = Math.max(320, Math.round(deskWidth))
  const height = Math.max(240, Math.round(deskHeight))
  const gutter = width > 980 ? ICON_GUTTER : MARGIN
  const w = Math.max(320, width - gutter - MARGIN)
  const h = Math.max(240, height - MARGIN * 2)
  return { x: gutter, y: MARGIN, w, h }
}
