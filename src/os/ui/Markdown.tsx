import { Fragment, type ReactNode } from 'react'

/** Minimal, safe Markdown → React (headings, lists, code, quotes, emphasis, links). No raw HTML. */
function inline(text: string, onLink?: (href: string) => void): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*]+\*|_[^_]+_)|(\[[^\]]+\]\([^)\s]+\))/g
  let last = 0
  let m: RegExpExecArray | null
  let key = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const token = m[0]
    if (m[1]) out.push(<code key={key++}>{token.slice(1, -1)}</code>)
    else if (m[2]) out.push(<b key={key++}>{token.slice(2, -2)}</b>)
    else if (m[3]) out.push(<i key={key++}>{token.slice(1, -1)}</i>)
    else {
      const [, label, href] = /\[([^\]]+)\]\(([^)\s]+)\)/.exec(token) ?? []
      const safe = /^(https?:|mailto:|lewis:)/.test(href) ? href : '#'
      out.push(
        <a
          key={key++}
          href={safe}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => {
            if (!onLink) return
            event.preventDefault()
            onLink(safe)
          }}
        >
          {label}
        </a>,
      )
    }
    last = m.index + token.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function Markdown({ source, onLink }: { readonly source: string; readonly onLink?: (href: string) => void }) {
  const lines = source.replace(/\r/g, '').split('\n')
  const blocks: ReactNode[] = []
  let i = 0
  let key = 0
  while (i < lines.length) {
    const line = lines[i]
    if (/^```/.test(line)) {
      const body: string[] = []
      i++
      while (i < lines.length && !/^```/.test(lines[i])) body.push(lines[i++])
      i++
      blocks.push(<pre key={key++}>{body.join('\n')}</pre>)
      continue
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line)
    if (heading) {
      const level = Math.min(4, heading[1].length + 1)
      const Tag = `h${level}` as 'h2'
      blocks.push(<Tag key={key++}>{inline(heading[2], onLink)}</Tag>)
      i++
      continue
    }
    if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+\.\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line)
      const items: string[] = []
      while (i < lines.length && (/^\s*[-*+]\s+/.test(lines[i]) || /^\s*\d+\.\s+/.test(lines[i]))) {
        items.push(lines[i].replace(/^\s*([-*+]|\d+\.)\s+/, ''))
        i++
      }
      const List = ordered ? 'ol' : 'ul'
      blocks.push(
        <List key={key++}>
          {items.map((item, n) => (
            <li key={n}>{inline(item, onLink)}</li>
          ))}
        </List>,
      )
      continue
    }
    if (/^>\s?/.test(line)) {
      const quote: string[] = []
      while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ''))
      blocks.push(<blockquote key={key++}>{inline(quote.join(' '), onLink)}</blockquote>)
      continue
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      blocks.push(<hr key={key++} />)
      i++
      continue
    }
    if (!line.trim()) {
      i++
      continue
    }
    const para: string[] = []
    while (i < lines.length && lines[i].trim() && !/^(#|```|>|\s*[-*+]\s|\s*\d+\.\s)/.test(lines[i])) para.push(lines[i++])
    blocks.push(<p key={key++}>{inline(para.join(' '), onLink)}</p>)
  }
  return <Fragment>{blocks}</Fragment>
}
