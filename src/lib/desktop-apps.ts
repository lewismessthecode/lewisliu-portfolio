import type { WindowId } from './window-state'

export const JOTION_URL = 'https://joootion.vercel.app/demo'

export const desktopApps = {
  portfolio: { title: 'Portfolio', label: 'Portfolio', icon: 'window-folder-icon' },
  resume: { title: 'Resume', label: 'Resume', icon: 'window-document-icon' },
  terminal: { title: 'C:\\Lewis\\Terminal.exe', label: 'Terminal', icon: 'win98-terminal-icon' },
  readme: { title: 'README.TXT — Notepad', label: 'README.TXT', icon: 'window-document-icon' },
  minesweeper: { title: 'Minesweeper', label: 'Minesweeper', icon: 'app-icon app-icon--minesweeper' },
  snake: { title: 'Snake', label: 'Snake', icon: 'app-icon app-icon--snake' },
  tetris: { title: 'Tetris', label: 'Tetris', icon: 'app-icon app-icon--tetris' },
  settings: { title: 'Control Panel', label: 'Control Panel', icon: 'app-icon app-icon--settings' },
  browser: { title: 'Internet Explorer', label: 'Internet Explorer', icon: 'app-icon app-icon--browser' },
  explorer: { title: 'Windows Explorer', label: 'Windows Explorer', icon: 'app-icon app-icon--explorer' },
  player: { title: 'Media Player', label: 'Media Player', icon: 'app-icon app-icon--player' },
  qq: { title: 'QQ', label: 'QQ', icon: 'app-icon app-icon--qq' },
} satisfies Record<WindowId, { title: string; label: string; icon: string }>
