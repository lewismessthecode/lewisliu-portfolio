import { useEffect, useRef, useState } from 'react'
import { projectSlug } from '../fs/tree'
import { iconSrc } from '../icons/icons'
import { useOs } from '../kernel'
import { AccessLabel, Menu, type MenuEntry } from '../ui/Menu'

interface StartItem {
  readonly label: string
  readonly icon: string
  readonly onSelect?: () => void
  readonly items?: readonly MenuEntry[]
}

export default function StartMenu({ onClose }: { readonly onClose: () => void }) {
  const os = useOs()
  const ref = useRef<HTMLDivElement>(null)
  const [sub, setSub] = useState<{ index: number; x: number; y: number; flipX: number; keyboard?: boolean } | null>(null)
  const [hot, setHot] = useState<number | null>(null)
  const timer = useRef(0)
  // The taskbar re-renders (flashing tray icons, clock) and hands us a new onClose each time; keep
  // the latest in a ref so the mount effect never re-runs and steals focus back to the first item.
  const close = useRef(onClose)
  close.current = onClose

  const launch = (appId: string, options?: Parameters<typeof os.launch>[1]) => () => os.launch(appId, options)
  const url = (href: string) => () => os.launch('iexplore', { props: { url: href, nonce: Date.now() } })

  const games: MenuEntry[] = [
    { label: 'Minesweeper', icon: 'mine', onSelect: launch('minesweeper') },
    { label: 'Solitaire', icon: 'cards', onSelect: launch('solitaire') },
    { label: 'Snake', icon: 'snake', onSelect: launch('snake') },
    { label: 'Blocks', icon: 'blocks', onSelect: launch('blocks') },
  ]
  const programs: MenuEntry[] = [
    {
      label: 'Accessories',
      icon: 'programs',
      items: [
        { label: 'Entertainment', icon: 'programs', items: [{ label: 'TTPlayer 千千静听', icon: 'cd', onSelect: launch('ttplayer') }] },
        { label: 'Games', icon: 'programs', items: games },
        { label: 'System Tools', icon: 'programs', items: [{ label: 'System Information', icon: 'computer', onSelect: launch('sysprops') }] },
        'sep',
        { label: 'Calculator', icon: 'calc', onSelect: launch('calculator') },
        { label: 'Command Prompt', icon: 'dos', onSelect: launch('dos') },
        { label: 'Notepad', icon: 'notepad', onSelect: launch('notepad') },
        { label: 'Paint', icon: 'paint', onSelect: launch('paint') },
        { label: 'Synchronize', icon: 'sync', onSelect: launch('sysprops') },
        { label: 'Windows Explorer', icon: 'folderOpen', onSelect: launch('explorer', { props: { path: 'C:\\' } }) },
        { label: 'WordPad', icon: 'resume', onSelect: launch('wordpad') },
      ],
    },
    {
      label: 'Online Services',
      icon: 'programs',
      items: [
        { label: 'QQ2008', icon: 'qq', onSelect: launch('qq') },
        { label: 'QQ空间', icon: 'qq', onSelect: launch('qzone') },
        { label: 'QQ农场', icon: 'farm', onSelect: launch('farm') },
        { label: '抢车位', icon: 'car', onSelect: launch('parking') },
        { label: '摩尔庄园', icon: 'globe', onSelect: launch('mole') },
      ],
    },
    { label: 'StartUp', icon: 'programs', items: [{ label: '(Empty)', disabled: true }] },
    { label: 'Internet Explorer', icon: 'globe', onSelect: launch('iexplore') },
    { label: 'Command Prompt', icon: 'dos', onSelect: launch('dos') },
    { label: 'Windows Explorer', icon: 'folderOpen', onSelect: launch('explorer', { props: { path: 'C:\\' } }) },
  ]
  const featured = os.data.projects
    .filter((project) => project.featuredOrder !== undefined)
    .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99))
  const favorites: MenuEntry[] = [
    { label: 'Channels', icon: 'programs', items: [{ label: '(Empty)', disabled: true }] },
    { label: 'Links', icon: 'programs', items: [
      { label: 'GitHub', icon: 'globe', onSelect: url('https://github.com/lewismessthecode') },
      { label: 'Jotion', icon: 'globe', onSelect: url('https://joootion.vercel.app/demo') },
    ] },
    { label: 'My Portfolio', icon: 'globe', onSelect: url('lewis://home') },
    { label: 'Résumé', icon: 'resume', onSelect: () => { window.location.assign('/resume') } },
    ...featured.map((project) => ({
      label: project.title,
      icon: 'globe',
      onSelect: url(`lewis://projects/${projectSlug(project.title)}`),
    })),
  ]
  const documents: MenuEntry[] = [
    { label: 'My Documents', icon: 'documents', onSelect: launch('explorer', { props: { path: 'C:\\My Documents' }, key: 'C:\\My Documents' }) },
    'sep',
    { label: 'README.TXT', icon: 'notepad', onSelect: () => os.openPath('C:\\My Documents\\README.TXT') },
    { label: 'ABOUT.TXT', icon: 'notepad', onSelect: () => os.openPath('C:\\My Documents\\ABOUT.TXT') },
    { label: 'Resume.doc', icon: 'resume', onSelect: launch('wordpad') },
    { label: 'Résumé page', icon: 'resume', onSelect: () => { window.location.assign('/resume') } },
  ]
  const settings: MenuEntry[] = [
    { label: '&Control Panel', icon: 'controlPanel', onSelect: launch('control') },
    { label: '&Display', icon: 'settings', onSelect: launch('display') },
    { label: '&Taskbar & Start Menu...', icon: 'settings', onSelect: launch('display') },
  ]
  const find: MenuEntry[] = [
    { label: 'For &Files or Folders...', icon: 'find', onSelect: launch('explorer', { props: { path: 'C:\\My Documents\\Projects' } }) },
    { label: 'On the &Internet...', icon: 'globe', onSelect: url('lewis://search') },
    { label: '&People...', icon: 'user', onSelect: launch('qq') },
  ]

  const items: Array<StartItem | 'sep'> = [
    { label: '&Programs', icon: 'programs', items: programs },
    { label: 'F&avorites', icon: 'folder', items: favorites },
    { label: '&Documents', icon: 'documents', items: documents },
    { label: '&Settings', icon: 'settings', items: settings },
    { label: 'S&earch', icon: 'find', items: find },
    { label: '&Help', icon: 'help', onSelect: () => os.openPath('C:\\My Documents\\README.TXT') },
    { label: '&Run...', icon: 'run', onSelect: () => os.showRun() },
    'sep',
    { label: '&Log Off Lewis...', icon: 'key', onSelect: () => os.requestShutdown() },
    { label: 'Sh&ut Down...', icon: 'shutdown', onSelect: () => os.requestShutdown() },
  ]

  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element
      if (!target.closest('.start-menu, .menu, .start-btn')) close.current()
    }
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { close.current(); document.querySelector<HTMLButtonElement>('.start-btn')?.focus() } }
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('keydown', onKey)
    ref.current?.querySelector<HTMLButtonElement>('.start-item')?.focus()
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('keydown', onKey)
      window.clearTimeout(timer.current)
    }
  }, [])

  const openSub = (index: number, el: HTMLElement, keyboard = false) => {
    const r = el.getBoundingClientRect()
    setSub({ index, x: r.right - 2, y: r.top - 3, flipX: r.left, keyboard })
  }

  const current = sub ? items[sub.index] : null

  return (
    <div
      className="start-menu"
      ref={ref}
      role="menu"
      onContextMenu={(event) => event.preventDefault()}
      onClick={(event) => {
        const item = (event.target as Element).closest('.menu-item')
        if (item && !item.hasAttribute('aria-haspopup')) onClose()
      }}
    >
      <div className="start-banner" aria-hidden="true">
        <span>
          <b>Lewis</b>2000 <i>Professional</i>
        </span>
      </div>
      <div className="start-items">
        {items.map((item, index) =>
          item === 'sep' ? (
            <div key={`sep-${index}`} className="menu-sep" />
          ) : (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className={`start-item${hot === index || sub?.index === index ? ' is-hot' : ''}`}
              onFocus={() => setHot(index)}
              onPointerEnter={(event) => {
                const el = event.currentTarget
                el.focus({ preventScroll: true })
                setHot(index)
                window.clearTimeout(timer.current)
                if (sub && sub.index !== index) setSub(null)
                if (item.items && sub?.index !== index) timer.current = window.setTimeout(() => openSub(index, el), 80)
              }}
              onKeyDown={(event) => {
                const all = [...(ref.current?.querySelectorAll<HTMLButtonElement>('.start-item') ?? [])]
                const at = all.indexOf(event.currentTarget)
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault(); window.clearTimeout(timer.current); setSub(null)
                  all[(at + (event.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus()
                } else if (event.key === 'ArrowRight' && item.items) { event.preventDefault(); openSub(index, event.currentTarget, true) }
              }}
              onClick={(event) => {
                if (item.items) openSub(index, event.currentTarget, event.detail === 0)
                else {
                  onClose()
                  item.onSelect?.()
                }
              }}
            >
              <img src={iconSrc(item.icon, 32)} width={32} height={32} alt="" />
              <span className="start-label">
                <AccessLabel text={item.label} />
              </span>
              {item.items && <i className="mi-sub" />}
            </button>
          ),
        )}
      </div>
      {sub && current && current !== 'sep' && current.items && (
        <Menu
          key={sub.index}
          items={current.items}
          x={sub.x}
          y={sub.y}
          flipX={sub.flipX}
          level={1}
          autoFocus={sub.keyboard ?? false}
          onClose={() => setSub(null)}
          onBack={() => { setSub(null); ref.current?.querySelectorAll<HTMLButtonElement>('.start-item')[items.slice(0, sub.index).filter(item => item !== 'sep').length]?.focus() }}
        />
      )}
    </div>
  )
}
