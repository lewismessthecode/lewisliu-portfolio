import { Painter } from './painter'

/** Original Win9x-style icons, drawn procedurally so the 16px and 32px variants share one description. */
type Draw = (p: Painter) => void

const bevel = (fill: string, sh = 'd', hi = 'w') => ({ fill, outline: 'k', hi, sh })

const folder: Draw = (p) => {
  p.rect(2, 6, 12, 5, { fill: 'y', outline: 'k', hi: 'h' })
  p.rect(2, 9, 28, 20, bevel('y', 'o', 'h'))
}

const page = (p: Painter, x = 7, y = 2, w = 19, h = 28) => {
  const ear = 6
  p.poly([[x, y], [x + w - ear, y], [x + w, y + ear], [x + w, y + h], [x, y + h]], { fill: 'w', outline: 'k' })
  p.poly([[x + w - ear, y], [x + w - ear, y + ear], [x + w, y + ear]], { fill: 's', outline: 'k' })
}

const docLines = (p: Painter, x: number, y0: number, y1: number, w: number, c = 'd') => {
  const step = p.size >= 32 ? 3 : 4
  for (let y = y0; y <= y1; y += step) p.rect(x, y, w, 1, c)
}

const TINY: Record<string, string[]> = {
  'C': ['www', 'w..', 'w..', 'w..', 'www'],
  ':': ['.', 'w', '.', 'w', '.'],
  '\\': ['w..', 'w..', '.w.', '..w', '..w'],
  '>': ['w..', '.w.', '..w', '.w.', 'w..'],
  '_': ['...', '...', '...', '...', 'www'],
}
/** Render a short string in a 3x5 pixel font, 1px letter spacing. */
const tinyText = (text: string) =>
  [0, 1, 2, 3, 4].map((row) => [...text].map((ch) => TINY[ch]?.[row] ?? '...').join('.'))

const littleWindow = (p: Painter, x: number, y: number, w: number, h: number) => {
  p.rect(x, y, w, h, { fill: 'w', outline: 'k' })
  p.rect(x + 1, y + 1, w - 2, Math.max(2, h / 5), 'n')
}

const icons = {
  computer(p) {
    p.rect(3, 2, 25, 20, bevel('s'))
    p.rect(6, 5, 19, 13, { fill: 't', outline: 'k' })
    if (p.size >= 32) {
      p.rect(8, 7, 6, 1, 'a')
      p.rect(8, 9, 3, 1, 'a')
    }
    p.dot(24, 19.5, 'G')
    p.rect(11, 22, 9, 3, { fill: 'd', outline: 'k' })
    p.rect(1, 24, 30, 6, bevel('s'))
    if (p.size >= 32) for (let x = 5; x < 27; x += 3) p.rect(x, 26, 2, 1, 'd')
  },
  folder,
  folderOpen(p) {
    p.rect(2, 6, 12, 5, { fill: 'y', outline: 'k', hi: 'h' })
    p.rect(2, 9, 26, 20, { fill: 'o', outline: 'k' })
    p.poly([[7, 14], [31, 14], [27, 29], [2, 29]], bevel('y', 'o', 'h'))
  },
  document(p) {
    page(p)
    docLines(p, 10, 10, 26, 13)
  },
  notepad(p) {
    p.rect(6, 4, 20, 26, { fill: 'w', outline: 'k' })
    p.rect(6, 2, 20, 5, { fill: 'u', outline: 'k' })
    if (p.size >= 32) for (let x = 8; x < 25; x += 3) p.rect(x, 0, 1, 4, 'd')
    docLines(p, 9, 11, 26, 14, 'k')
  },
  dos(p) {
    p.rect(1, 4, 30, 25, bevel('s'))
    p.rect(3, 6, 26, 3, 'n')
    p.rect(3, 10, 26, 17, 'k')
    if (p.size >= 32) {
      p.stamp(5, 14, tinyText('C:\\>_'))
    } else {
      p.rect(4, 14, 8, 2, 'w')
      p.rect(14, 20, 6, 2, 'w')
    }
  },
  globe(p) {
    p.circle(16, 16, 14, { fill: 'b', outline: 'n', hi: 'a' })
    p.poly([[8, 7], [15, 6], [17, 10], [14, 14], [15, 20], [12, 24], [9, 18], [6, 13]], { fill: 'e', hi: 'G' })
    p.poly([[19, 12], [26, 10], [28, 17], [23, 25], [19, 21], [21, 16]], { fill: 'e', hi: 'G' })
    p.dot(10, 5, 'w')
    p.dot(7, 8, 'w')
  },
  recycle(p) {
    p.poly([[5, 7], [27, 7], [24, 30], [8, 30]], bevel('s'))
    p.ellipse(16, 7, 11, 3, { fill: 'd', outline: 'k' })
    p.line(11, 10, 12, 28, 'd')
    p.line(16, 10, 16, 28, 'd')
    p.line(21, 10, 20, 28, 'd')
  },
  mine(p) {
    p.rect(15, 2, 3, 28, 'k')
    p.rect(2, 15, 28, 3, 'k')
    p.line(6, 6, 26, 26, 'k')
    p.line(26, 6, 6, 26, 'k')
    p.line(7, 6, 26, 25, 'k')
    p.line(25, 6, 6, 25, 'k')
    p.circle(16.5, 16.5, 9, 'k')
    p.rect(12, 12, 4, 4, 'w')
  },
  snake(p) {
    const parts: Array<[number, number, number, number]> = [
      [5, 4, 21, 6],
      [5, 4, 6, 14],
      [5, 13, 21, 6],
      [20, 13, 6, 14],
      [3, 21, 23, 6],
    ]
    const px = parts.map(([x, y, w, h]) => [p.u(x), p.u(y), p.u(x + w), p.u(y + h)])
    p.shape((x, y) => px.some(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1), { fill: 'G', outline: 'e', hi: 'w', sh: 'e' })
    p.rect(22, 5, 2, 2, 'k')
    p.rect(26, 7, 4, 1, 'r')
  },
  blocks(p) {
    p.rect(2, 6, 10, 10, bevel('r', 'm'))
    p.rect(11, 6, 10, 10, bevel('y', 'o'))
    p.rect(20, 6, 10, 10, bevel('G', 'e'))
    p.rect(11, 15, 10, 10, bevel('a', 't'))
  },
  controlPanel(p) {
    folder(p)
    littleWindow(p, 11, 12, 17, 13)
    p.rect(14, 19, 10, 1, 'k')
    p.rect(17, 17, 2, 5, { fill: 's', outline: 'k' })
  },
  briefcase(p) {
    p.rect(11, 4, 10, 6, { outline: 'k' })
    p.rect(12, 5, 8, 1, 'c')
    p.rect(2, 9, 28, 20, bevel('B', 'm', 'c'))
    p.rect(3, 17, 26, 2, 'm')
    p.rect(14, 15, 5, 5, { fill: 'y', outline: 'k' })
  },
  resume(p) {
    page(p)
    p.rect(10, 8, 6, 7, { fill: 'x', outline: 'k' })
    p.rect(17, 9, 5, 1, 'n')
    p.rect(17, 12, 4, 1, 'n')
    docLines(p, 10, 18, 27, 13)
  },
  cd(p) {
    p.circle(16, 16, 14, { fill: 'l', outline: 'k', hi: 'w', sh: 'd' })
    p.circle(16, 16, 10, 'a')
    p.circle(16, 16, 8, 'f')
    p.circle(16, 16, 6, 'y')
    p.circle(16, 16, 4, { fill: 's', outline: 'd' })
    p.circle(16, 16, 2, 'w')
    if (p.size >= 32) {
      p.rect(25, 2, 2, 10, 'n')
      p.ellipse(23.5, 12, 3.5, 2.5, 'n')
    }
  },
  help(p) {
    p.rect(5, 2, 21, 28, bevel('n', 'k', 'b'))
    p.rect(22, 4, 5, 25, { fill: 'w', outline: 'k' })
    if (p.size >= 32)
      p.stamp(11, 9, ['.yyyy.', 'yy..yy', '....yy', '...yy.', '..yy..', '..yy..', '......', '..yy..', '..yy..'])
    else p.stamp(6, 4, ['yyy', '..y', '.y.', '...', '.y.'])
  },
  run(p) {
    littleWindow(p, 2, 3, 26, 21)
    p.poly([[14, 16], [26, 16], [26, 12], [31, 20], [26, 28], [26, 24], [14, 24]], { fill: 'G', outline: 'k' })
  },
  find(p) {
    page(p, 3, 2, 18, 24)
    docLines(p, 6, 9, 21, 10)
    p.circle(18, 17, 8, { fill: 'a', outline: 'k', hi: 'w' })
    p.poly([[22, 22], [25, 19], [31, 26], [28, 29]], { fill: 'm', outline: 'k' })
  },
  programs(p) {
    folder(p)
    littleWindow(p, 8, 13, 16, 12)
  },
  documents(p) {
    folder(p)
    page(p, 12, 4, 15, 20)
    docLines(p, 14, 11, 20, 9)
  },
  settings(p) {
    folder(p)
    p.circle(19, 19, 7, { fill: 's', outline: 'k', hi: 'w', sh: 'd' })
    p.circle(19, 19, 2.5, { fill: 'y', outline: 'k' })
  },
  shutdown(p) {
    p.rect(3, 3, 25, 19, bevel('s'))
    p.rect(6, 6, 19, 12, { fill: 'n', outline: 'k' })
    p.circle(18, 11, 3, 'y')
    p.circle(19.5, 10, 2.6, 'n')
    p.rect(1, 23, 30, 6, bevel('s'))
  },
  info(p) {
    p.circle(16, 15, 14, { fill: 'w', outline: 'k' })
    p.poly([[8, 25], [6, 31], [14, 27]], { fill: 'w', outline: 'k' })
    p.rect(14, 6, 4, 4, 'b')
    p.rect(14, 12, 4, 12, 'b')
  },
  warning(p) {
    p.poly([[16, 1], [31, 29], [1, 29]], { fill: 'y', outline: 'k' })
    p.rect(14.5, 10, 3, 11, 'k')
    p.rect(14.5, 23, 3, 3, 'k')
  },
  error(p) {
    p.circle(16, 16, 15, { fill: 'r', outline: 'm' })
    for (const o of [-1, 0, 1]) {
      p.line(10 + o, 10, 22 + o, 22, 'w')
      p.line(22 + o, 10, 10 + o, 22, 'w')
    }
  },
  question(p) {
    p.circle(16, 15, 14, { fill: 'w', outline: 'k' })
    p.poly([[8, 25], [6, 31], [14, 27]], { fill: 'w', outline: 'k' })
    p.stamp(11, 6, ['.bbbbbb.', 'bb....bb', 'bb....bb', '.....bb.', '....bb..', '...bb...', '...bb...', '........', '...bb...', '...bb...'])
  },
  logo(p) {
    p.rect(3, 4, 26, 20, bevel('s'))
    p.rect(6, 7, 20, 14, { fill: 't', outline: 'k' })
    p.rect(9, 10, 3, 8, 'y')
    p.rect(9, 15, 8, 3, 'y')
    p.rect(19, 10, 4, 4, 'a')
    p.rect(19, 15, 4, 3, 'a')
    p.rect(10, 24, 12, 4, { fill: 'd', outline: 'k' })
  },
  user(p) {
    p.circle(16, 10, 7, { fill: 'x', outline: 'k' })
    p.poly([[4, 30], [7, 20], [25, 20], [28, 30]], bevel('b', 'n', 'u'))
  },
  key(p) {
    p.circle(10, 16, 7, bevel('y', 'o', 'h'))
    p.circle(10, 16, 2.5, { fill: '.', outline: 'k' })
    p.rect(16, 14, 14, 4, bevel('y', 'o', 'h'))
    p.rect(24, 17, 3, 5, { fill: 'y', outline: 'k' })
  },
  speaker(p) {
    p.rect(4, 11, 7, 10, bevel('s'))
    p.poly([[10, 11], [19, 3], [19, 29], [10, 21]], bevel('s'))
    p.line(23, 10, 25, 16, 'k')
    p.line(25, 16, 23, 22, 'k')
    p.line(27, 6, 30, 16, 'k')
    p.line(30, 16, 27, 26, 'k')
  },
  clock(p) {
    p.circle(16, 16, 14, bevel('w', 's', 'w'))
    p.rect(15, 6, 2, 11, 'k')
    p.rect(15, 15, 9, 2, 'k')
  },
  floppy(p) {
    p.rect(4, 3, 24, 26, bevel('n', 'k', 'b'))
    p.rect(9, 3, 14, 9, { fill: 's', outline: 'k' })
    p.rect(17, 4, 4, 6, 'n')
    p.rect(8, 16, 16, 13, { fill: 'w', outline: 'k' })
    docLines(p, 10, 19, 26, 12, 'd')
  },
  drive(p) {
    p.rect(1, 12, 30, 12, bevel('s'))
    p.rect(4, 18, 6, 2, 'G')
    p.rect(14, 16, 14, 1, 'd')
    p.rect(14, 19, 14, 1, 'd')
  },
  cdrom(p) {
    p.rect(1, 16, 30, 11, bevel('s'))
    p.rect(5, 20, 22, 3, { fill: 'k' })
    p.circle(16, 10, 9, { fill: 'l', outline: 'k', hi: 'w' })
    p.circle(16, 10, 5, 'a')
    p.circle(16, 10, 2, 'w')
  },
  'tb-back'(p) {
    p.poly([[2, 16], [14, 4], [14, 11], [29, 11], [29, 21], [14, 21], [14, 28]], { fill: 'G', outline: 'k', hi: 'w', sh: 'e' })
  },
  'tb-forward'(p) {
    p.poly([[30, 16], [18, 4], [18, 11], [3, 11], [3, 21], [18, 21], [18, 28]], { fill: 'G', outline: 'k', hi: 'w', sh: 'e' })
  },
  'tb-up'(p) {
    p.rect(1, 8, 12, 5, { fill: 'y', outline: 'k' })
    p.rect(1, 11, 28, 19, { fill: 'y', outline: 'k', hi: 'h', sh: 'o' })
    p.poly([[17, 2], [27, 12], [21, 12], [21, 24], [13, 24], [13, 12], [7, 12]], { fill: 'k' })
  },
  'tb-cut'(p) {
    p.line(8, 2, 20, 20, 'k')
    p.line(24, 2, 12, 20, 'k')
    p.circle(9, 24, 5, { fill: '.', outline: 'n' })
    p.circle(23, 24, 5, { fill: '.', outline: 'n' })
  },
  'tb-copy'(p) {
    page(p, 2, 2, 16, 20)
    page(p, 13, 10, 16, 20)
    docLines(p, 16, 18, 26, 9, 'n')
  },
  'tb-paste'(p) {
    p.rect(3, 5, 20, 25, bevel('B', 'm', 'c'))
    p.rect(8, 2, 10, 6, { fill: 's', outline: 'k' })
    page(p, 13, 12, 17, 18)
  },
  'tb-delete'(p) {
    for (const o of [-2, -1, 0, 1, 2]) {
      p.line(5 + o, 5, 27 + o, 27, 'r')
      p.line(27 + o, 5, 5 + o, 27, 'r')
    }
  },
  'tb-props'(p) {
    littleWindow(p, 2, 3, 28, 24)
    p.rect(6, 12, 5, 5, { fill: 'w', outline: 'k' })
    p.rect(13, 13, 13, 2, 'k')
    p.rect(6, 20, 5, 5, { fill: 'w', outline: 'k' })
    p.rect(13, 21, 13, 2, 'k')
  },
  'tb-views'(p) {
    for (const [x, y] of [[2, 3], [17, 3], [2, 17], [17, 17]]) {
      p.rect(x, y, 6, 6, { fill: 'y', outline: 'k' })
      p.rect(x + 8, y + 2, 5, 2, 'n')
    }
  },
  'tb-stop'(p) {
    page(p, 4, 2, 22, 28)
    p.circle(16, 18, 9, { fill: 'r', outline: 'm' })
    p.line(12, 14, 20, 22, 'w')
    p.line(20, 14, 12, 22, 'w')
  },
  'tb-refresh'(p) {
    page(p, 4, 2, 22, 28)
    p.circle(15, 17, 8, { fill: '.', outline: 'e' })
    p.circle(15, 17, 7, { fill: '.', outline: 'G' })
    p.rect(19, 10, 6, 4, 'w')
    p.poly([[18, 8], [25, 8], [25, 15]], { fill: 'e' })
  },
  'tb-home'(p) {
    p.poly([[16, 2], [31, 15], [1, 15]], { fill: 'r', outline: 'm' })
    p.rect(5, 14, 22, 16, bevel('w', 's', 'w'))
    p.rect(13, 20, 6, 10, { fill: 'B', outline: 'k' })
    p.rect(7, 18, 4, 4, { fill: 'a', outline: 'k' })
  },
  'tb-search'(p) {
    p.circle(13, 13, 10, { fill: 'b', outline: 'n', hi: 'a' })
    p.poly([[7, 9], [13, 6], [15, 12], [10, 17]], 'e')
    p.poly([[20, 21], [23, 18], [31, 26], [28, 29]], { fill: 'm', outline: 'k' })
  },
  'tb-favorites'(p) {
    p.rect(2, 6, 12, 5, { fill: 'y', outline: 'k' })
    p.rect(2, 9, 28, 20, bevel('y', 'o', 'h'))
    p.poly([[18, 11], [20, 17], [26, 17], [21, 21], [23, 27], [18, 23], [13, 27], [15, 21], [10, 17], [16, 17]], { fill: 'r', outline: 'm' })
  },
  'tb-print'(p) {
    page(p, 8, 2, 16, 12)
    p.rect(2, 12, 28, 12, bevel('s'))
    p.rect(7, 22, 18, 8, { fill: 'w', outline: 'k' })
    p.dot(25, 15, 'G')
  },
  'tb-mail'(p) {
    p.rect(2, 7, 28, 19, { fill: 'w', outline: 'k' })
    p.line(2, 7, 16, 18, 'k')
    p.line(30, 7, 16, 18, 'k')
  },
  'tb-history'(p) {
    icons.clock(p)
  },
  'tb-fullscreen'(p) {
    p.rect(2, 3, 28, 25, { fill: 'b', outline: 'k' })
    p.rect(3, 4, 26, 3, 'n')
  },
} satisfies Record<string, Draw>


// ─── Windows 2000-style (256-colour, softly shaded) redraws ───
const F = { line: '#8a6a14', hi: '#fffbe0', top: '#fff1a8', bottom: '#e2ad3c', sh: '#c08a22', tab: '#f6cf62' }

const folder2k: Draw = (p) => {
  p.rect(2, 6, 12, 5, { fill: F.tab, outline: F.line, hi: F.hi })
  p.rect(2, 9, 28, 20, { fill: p.vgrad(9, 29, F.top, F.bottom), outline: F.line, hi: F.hi, sh: F.sh })
}

const page2k = (p: Painter, x = 7, y = 2, w = 19, h = 28) => {
  const ear = 6
  p.poly([[x, y], [x + w - ear, y], [x + w, y + ear], [x + w, y + h], [x, y + h]], { fill: p.dgrad('#ffffff', '#dde3ea'), outline: '#5b6470' })
  p.poly([[x + w - ear, y], [x + w - ear, y + ear], [x + w, y + ear]], { fill: '#c9d1da', outline: '#5b6470' })
}

const beige = (p: Painter) => ({ fill: p.vgrad(0, 32, '#f6f3e8', '#c9c2a8'), outline: '#55503f', hi: '#ffffff', sh: '#a29a7e' })

const win2k = {
  folder: folder2k,
  folderOpen(p) {
    p.rect(2, 6, 12, 5, { fill: F.tab, outline: F.line })
    p.rect(2, 9, 26, 20, { fill: '#c08a22', outline: F.line })
    p.poly([[7, 14], [31, 14], [27, 29], [2, 29]], { fill: p.vgrad(14, 29, F.top, F.bottom), outline: F.line, hi: F.hi })
  },
  documents(p) {
    folder2k(p)
    page2k(p, 12, 3, 15, 20)
    for (let y = 10; y <= 19; y += 3) p.rect(14, y, 9, 1, '#7d93b2')
  },
  document(p) {
    page2k(p)
    for (let y = 10; y <= 26; y += p.size >= 32 ? 3 : 4) p.rect(10, y, 13, 1, '#8ea2be')
  },
  notepad(p) {
    p.rect(6, 4, 20, 26, { fill: p.dgrad('#ffffff', '#e2e8f0'), outline: '#4b5563' })
    p.rect(6, 2, 20, 5, { fill: p.vgrad(2, 7, '#7fb2ea', '#2a62b8'), outline: '#1f3f73' })
    if (p.size >= 32) for (let x = 8; x < 25; x += 3) p.rect(x, 0, 1, 4, '#9aa3ad')
    for (let y = 11; y <= 26; y += p.size >= 32 ? 3 : 4) p.rect(9, y, 14, 1, '#6f86a8')
  },
  computer(p) {
    p.rect(3, 2, 25, 20, beige(p))
    p.rect(6, 5, 19, 13, { fill: p.vgrad(5, 18, '#1b4f96', '#86b8ea'), outline: '#262626' })
    if (p.size >= 32) {
      p.rect(8, 7, 7, 1, '#d8ecff')
      p.rect(8, 9, 4, 1, '#d8ecff')
    }
    p.dot(24, 19.5, '#2fd02f')
    p.rect(11, 22, 9, 3, { fill: '#a29a7e', outline: '#55503f' })
    p.rect(1, 24, 30, 6, beige(p))
    if (p.size >= 32) for (let x = 5; x < 27; x += 3) p.rect(x, 26, 2, 1, '#8c846a')
  },
  network(p) {
    // Win2000 "My Network Places": a globe behind two small networked PCs.
    p.ellipse(16, 11, 10, 10, { fill: p.radial(13, 8, 12, '#9fd2ff', '#1f5fb8'), outline: '#163f7a' })
    p.rect(11, 5, 6, 3, '#3aa04a')
    p.rect(17, 11, 6, 4, '#3aa04a')
    const pc = (x: number, y: number) => {
      p.rect(x, y, 12, 9, beige(p))
      p.rect(x + 2, y + 2, 8, 5, { fill: p.vgrad(y + 2, y + 7, '#1b4f96', '#86b8ea'), outline: '#262626' })
      p.rect(x + 4, y + 9, 4, 2, '#a29a7e')
    }
    pc(1, 17)
    pc(19, 17)
    p.rect(7, 29, 18, 1, '#262626')
    p.rect(7, 28, 1, 2, '#262626')
    p.rect(24, 28, 1, 2, '#262626')
  },
  recycle(p) {
    p.poly([[5, 7], [27, 7], [24, 30], [8, 30]], { fill: p.hgrad(5, 27, '#f2f2f2', '#8e8e8e'), outline: '#454545', hi: '#ffffff' })
    p.ellipse(16, 7, 11, 3, { fill: '#6d6d6d', outline: '#3a3a3a' })
    p.line(11, 10, 12, 28, '#a9a9a9')
    p.line(16, 10, 16, 28, '#a9a9a9')
    p.line(21, 10, 20, 28, '#a9a9a9')
    // generic recycling arrows
    p.poly([[13, 15], [16, 12], [19, 15]], { fill: '#2c9a2c' })
    p.poly([[11, 22], [13, 18], [15, 22]], { fill: '#2c9a2c' })
    p.poly([[17, 22], [19, 18], [21, 22]], { fill: '#2c9a2c' })
  },
  recycleFull(p) {
    win2k.recycle(p)
    p.poly([[7, 7], [12, 1], [17, 5], [21, 0], [26, 6]], { fill: '#ffffff', outline: '#7a7a7a' })
    p.poly([[10, 6], [14, 3], [18, 7]], { fill: '#fff6c8', outline: '#9a8a50' })
  },
  globe(p) {
    p.circle(16, 16, 14, { fill: p.radial(11, 10, 20, '#d7ecff', '#1b56b8'), outline: '#123b7a' })
    p.poly([[8, 7], [15, 6], [17, 10], [14, 14], [15, 20], [12, 24], [9, 18], [6, 13]], { fill: p.vgrad(6, 24, '#8fe07a', '#2b8a2b') })
    p.poly([[19, 12], [26, 10], [28, 17], [23, 25], [19, 21], [21, 16]], { fill: p.vgrad(10, 25, '#8fe07a', '#2b8a2b') })
    p.dot(10, 5, '#ffffff')
  },
  dos(p) {
    p.rect(1, 4, 30, 25, { fill: '#d4d0c8', outline: '#404040', hi: '#ffffff', sh: '#808080' })
    p.rect(3, 6, 26, 3, p.hgrad(3, 29, '#0a246a', '#a6caf0'))
    p.rect(3, 10, 26, 17, '#000000')
    if (p.size >= 32) p.stamp(5, 14, tinyText('C:\\>_').map((r) => r.replace(/w/g, 's')))
    else {
      p.rect(4, 14, 8, 2, '#c0c0c0')
      p.rect(14, 20, 6, 2, '#c0c0c0')
    }
  },
  controlPanel(p) {
    folder2k(p)
    p.rect(11, 12, 17, 13, { fill: '#ffffff', outline: '#404040' })
    p.rect(12, 13, 15, 3, p.hgrad(12, 27, '#0a246a', '#a6caf0'))
    p.rect(14, 20, 10, 1, '#404040')
    p.rect(17, 18, 2, 5, { fill: '#d4d0c8', outline: '#404040' })
  },
  cards(p) {
    const card = (x: number, y: number, suit: 'heart' | 'spade') => {
      p.rect(x, y, 15, 21, { fill: p.dgrad('#ffffff', '#e6e6e6'), outline: '#3a3a3a' })
      const color = suit === 'heart' ? '#d01818' : '#111111'
      if (suit === 'heart') {
        p.circle(x + 5.5, y + 9, 2.6, color)
        p.circle(x + 9.5, y + 9, 2.6, color)
        p.poly([[x + 3, y + 10], [x + 12, y + 10], [x + 7.5, y + 15.5]], color)
      } else {
        p.poly([[x + 7.5, y + 5], [x + 12, y + 11], [x + 3, y + 11]], color)
        p.circle(x + 5.5, y + 11, 2.4, color)
        p.circle(x + 9.5, y + 11, 2.4, color)
        p.rect(x + 7, y + 12, 1.5, 4, color)
      }
    }
    card(3, 3, 'spade')
    card(14, 8, 'heart')
  },
  programs(p) {
    folder2k(p)
    p.rect(8, 13, 16, 12, { fill: '#ffffff', outline: '#404040' })
    p.rect(9, 14, 14, 3, p.hgrad(9, 23, '#0a246a', '#a6caf0'))
  },
  settings(p) {
    folder2k(p)
    p.circle(19, 19, 7, { fill: p.radial(17, 17, 9, '#ffffff', '#8c8c8c'), outline: '#3a3a3a' })
    p.circle(19, 19, 2.5, { fill: '#f2c94c', outline: '#3a3a3a' })
  },
  'tb-back'(p) {
    p.poly([[2, 16], [14, 4], [14, 11], [29, 11], [29, 21], [14, 21], [14, 28]], { fill: p.vgrad(4, 28, '#a7ea8e', '#2f9a2f'), outline: '#1d5e1d', hi: '#e2ffd8' })
  },
  'tb-forward'(p) {
    p.poly([[30, 16], [18, 4], [18, 11], [3, 11], [3, 21], [18, 21], [18, 28]], { fill: p.vgrad(4, 28, '#a7ea8e', '#2f9a2f'), outline: '#1d5e1d', hi: '#e2ffd8' })
  },
  'tb-up'(p) {
    folder2k(p)
    p.poly([[17, 2], [27, 12], [21, 12], [21, 24], [13, 24], [13, 12], [7, 12]], { fill: '#2f2f2f' })
  },
  calc(p) {
    p.rect(3, 2, 26, 28, beige(p))
    p.rect(6, 5, 20, 7, { fill: '#b8d4a8', outline: '#404040' })
    if (p.size >= 32) p.stamp(8, 8, tinyText('0').map((r) => r.replace(/w/g, 'k')))
    const keys = [[6, 15], [13, 15], [20, 15], [6, 21], [13, 21], [20, 21], [6, 26], [13, 26]]
    for (const [x, y] of keys) p.rect(x, y, 5, 4, { fill: '#e8e8e8', outline: '#606060' })
    p.rect(20, 21, 5, 9, { fill: '#f0a040', outline: '#804000' })
  },
  paint(p) {
    p.rect(2, 2, 28, 22, { fill: '#ffffff', outline: '#404040' })
    p.circle(10, 10, 3, '#d02020')
    p.circle(17, 8, 2.5, '#2040d0')
    p.circle(21, 14, 3, '#e0c020')
    p.line(6, 17, 20, 18, '#208020')
    // palette + brush
    p.ellipse(10, 25, 7, 4, { fill: '#d4c8a8', outline: '#6a5a3a' })
    p.circle(7, 24, 1, '#d02020')
    p.circle(10, 23, 1, '#2040d0')
    p.circle(13, 24, 1, '#20a020')
    p.line(18, 30, 28, 20, '#8a5a2a')
    p.rect(27, 18, 2, 4, { fill: '#c0c0c0', outline: '#404040' })
  },
  sync(p) {
    p.circle(16, 16, 12, { fill: '.', outline: '#3a6ea5' })
    p.circle(16, 16, 11, { fill: '.', outline: '#6fa8e0' })
    p.poly([[16, 4], [23, 12], [9, 12]], { fill: '#2f6db5', outline: '#123b6e' })
    p.poly([[16, 28], [9, 20], [23, 20]], { fill: '#2f6db5', outline: '#123b6e' })
  },
  'pt-pencil'(p) {
    p.line(5, 27, 22, 10, '#3a3a3a')
    p.line(5, 27, 4, 30, '#3a3a3a')
    p.poly([[22, 6], [27, 11], [24, 14], [19, 9]], { fill: '#e0b040', outline: '#5a4010' })
    p.poly([[4, 31], [6, 25], [9, 28]], { fill: '#202020' })
  },
  'pt-brush'(p) {
    p.line(6, 28, 20, 12, '#8a5a2a')
    p.line(7, 29, 21, 13, '#8a5a2a')
    p.rect(20, 7, 6, 8, { fill: '#c0c0c0', outline: '#404040' })
    p.rect(19, 14, 8, 3, { fill: '#a0a0a0', outline: '#404040' })
    p.circle(5, 28, 3, '#202020')
  },
  'pt-eraser'(p) {
    p.poly([[6, 20], [18, 8], [27, 17], [15, 29]], { fill: '#f2a0b8', outline: '#60303f' })
    p.poly([[12, 14], [18, 8], [27, 17], [21, 23]], { fill: '#ffffff', outline: '#60303f' })
    p.rect(3, 26, 26, 4, { fill: '#ffffff', outline: '#808080' })
  },
  'pt-fill'(p) {
    p.poly([[6, 16], [16, 6], [27, 17], [17, 27]], { fill: '#e8e8e8', outline: '#303030' })
    p.poly([[8, 16], [16, 8], [25, 17], [17, 25]], { fill: '#2f6db5' })
    p.poly([[24, 20], [30, 28], [24, 30]], { fill: '#3aa0e0' })
  },
  'pt-picker'(p) {
    p.line(4, 28, 18, 14, '#303030')
    p.circle(23, 9, 5, { fill: '.', outline: '#303030' })
    p.rect(2, 28, 4, 3, { fill: '#303030' })
  },
  'pt-line'(p) {
    p.line(4, 27, 27, 5, '#303030')
    p.rect(2, 25, 4, 4, '#303030')
    p.rect(25, 3, 4, 4, '#303030')
  },
  'pt-rect'(p) {
    p.rect(4, 7, 24, 18, { fill: '.', outline: '#303030' })
    p.rect(2, 5, 3, 3, '#303030')
    p.rect(27, 24, 3, 3, '#303030')
  },
  'pt-ellipse'(p) {
    p.ellipse(16, 16, 13, 10, { fill: '.', outline: '#303030' })
    p.rect(2, 13, 3, 3, '#303030')
    p.rect(27, 13, 3, 3, '#303030')
  },
  virus(p) {
    p.circle(16, 16, 9, { fill: p.radial(13, 13, 12, '#f0a0a0', '#a00000'), outline: '#500000' })
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
      p.line(16 + dx * 9, 16 + dy * 9, 16 + dx * 14, 16 + dy * 14, '#500000')
      p.circle(16 + dx * 14, 16 + dy * 14, 1.6, '#500000')
    }
    p.circle(13, 14, 1.6, '#ffffff')
    p.circle(19, 14, 1.6, '#ffffff')
    p.rect(13, 20, 6, 1, '#500000')
  },
  car(p) {
    p.rect(3, 15, 26, 9, { fill: '#d02020', outline: '#400000', hi: '#ff8080' })
    p.poly([[8, 15], [12, 8], [22, 8], [26, 15]], { fill: '#d02020', outline: '#400000' })
    p.rect(12, 10, 8, 4, { fill: '#bfe6ff', outline: '#204060' })
    p.circle(9, 25, 3.4, '#202020')
    p.circle(23, 25, 3.4, '#202020')
    p.circle(9, 25, 1.3, '#c0c0c0')
    p.circle(23, 25, 1.3, '#c0c0c0')
  },
  farm(p) {
    p.rect(1, 20, 30, 10, { fill: p.vgrad(20, 30, '#8a5a32', '#5a3518'), outline: '#3a2010' })
    p.line(16, 22, 16, 8, '#2f8a2f')
    p.line(16, 22, 16, 8, '#2f8a2f')
    p.circle(9, 12, 5, { fill: '#4cb04c', outline: '#1f5a1f' })
    p.circle(23, 11, 5, { fill: '#4cb04c', outline: '#1f5a1f' })
    p.circle(16, 7, 5, { fill: '#ffd23a', outline: '#8a6400' })
    p.rect(2, 28, 29, 1, '#3a2010')
  },
} satisfies Record<string, Draw>

const allIcons: Record<string, Draw> = { ...icons, ...win2k }

export type IconName = keyof typeof icons | keyof typeof win2k

const IMAGE_ICONS: Record<string, { 16: string; 32: string }> = {
  qq: { 16: '/qq/img/qq-desktop-16.png', 32: '/qq/img/qq-desktop-32.png' },
}

const cache = new Map<string, string>()

export function iconSrc(name: IconName | string, size: 16 | 32 = 32): string {
  const image = IMAGE_ICONS[name]
  if (image) return image[size]
  const key = `${name}@${size}`
  let uri = cache.get(key)
  if (!uri) {
    const draw = allIcons[name] ?? allIcons.document
    const painter = new Painter(size)
    draw(painter)
    uri = painter.toDataUri()
    cache.set(key, uri)
  }
  return uri
}

export const iconNames = Object.keys(allIcons) as IconName[]
