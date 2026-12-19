import type { AppManifest } from '../os/kernel'
import IExplore from './iexplore/IExplore'

/** Every program on the machine. Components are code-split and only loaded when first opened. */
export const APPS: readonly AppManifest[] = [
  { id: 'explorer', title: 'Exploring', icon: 'folderOpen', defaultSize: { w: 560, h: 400 }, minSize: { w: 260, h: 180 }, load: () => import('./explorer/Explorer') },
  { id: 'calculator', title: 'Calculator', icon: 'calc', singleton: true, resizable: false, autoSize: true, keepSizeOnMobile: true, defaultSize: { w: 264, h: 330 }, load: () => import('./calculator/Calculator') },
  { id: 'paint', title: 'untitled - Paint', icon: 'paint', chrome: 'win98', resizable: true, defaultSize: { w: 720, h: 560 }, minSize: { w: 420, h: 360 }, load: () => import('./paint/Paint') },
  { id: 'notepad', title: 'Untitled - Notepad', icon: 'notepad', defaultSize: { w: 500, h: 360 }, minSize: { w: 200, h: 120 }, load: () => import('./notepad/Notepad') },
  { id: 'dos', title: 'Command Prompt', icon: 'dos', defaultSize: { w: 600, h: 380 }, minSize: { w: 300, h: 160 }, load: () => import('./dos/Dos') },
  { id: 'iexplore', title: 'Internet Explorer', icon: 'globe', singleton: true, component: IExplore, defaultSize: { w: 820, h: 600 }, minSize: { w: 320, h: 240 }, load: async () => ({ default: IExplore }) },
  { id: 'wordpad', title: 'Resume.doc - WordPad', icon: 'resume', singleton: true, defaultSize: { w: 700, h: 560 }, minSize: { w: 320, h: 240 }, load: () => import('./wordpad/WordPad') },
  { id: 'control', title: 'Control Panel', icon: 'controlPanel', singleton: true, defaultSize: { w: 460, h: 320 }, load: () => import('./control/ControlPanel') },
  { id: 'display', title: 'Display Properties', icon: 'settings', singleton: true, chrome: 'dialog', help: true, resizable: false, autoSize: true, placement: 'center', keepSizeOnMobile: true, defaultSize: { w: 404, h: 452 }, load: () => import('./control/DisplayProperties') },
  { id: 'ieoptions', title: 'Internet 选项', icon: 'globe', singleton: true, chrome: 'dialog', resizable: false, autoSize: true, placement: 'center', keepSizeOnMobile: true, defaultSize: { w: 400, h: 280 }, load: () => import('./iexplore/InternetOptions') },
  { id: 'about', title: 'About Lewis 2000', icon: 'computer', singleton: true, chrome: 'dialog', resizable: false, autoSize: true, placement: 'center', keepSizeOnMobile: true, defaultSize: { w: 420, h: 330 }, load: () => import('./system/About') },
  { id: 'sysprops', title: 'System Properties', icon: 'computer', singleton: true, chrome: 'dialog', help: true, resizable: false, autoSize: true, placement: 'center', keepSizeOnMobile: true, defaultSize: { w: 404, h: 420 }, load: () => import('./control/SystemProperties') },
  { id: 'datetime', title: 'Date/Time Properties', icon: 'clock', singleton: true, chrome: 'dialog', help: true, resizable: false, autoSize: true, placement: 'center', keepSizeOnMobile: true, defaultSize: { w: 360, h: 300 }, load: () => import('./control/DateTime') },
  { id: 'minesweeper', title: 'Minesweeper', icon: 'mine', singleton: true, resizable: false, autoSize: true, keepSizeOnMobile: true, defaultSize: { w: 170, h: 250 }, load: () => import('./games/Minesweeper') },
  { id: 'snake', title: 'Snake', icon: 'snake', singleton: true, resizable: false, autoSize: true, defaultSize: { w: 340, h: 420 }, load: () => import('./games/Snake') },
  { id: 'blocks', title: 'Blocks', icon: 'blocks', singleton: true, resizable: false, autoSize: true, keepSizeOnMobile: true, defaultSize: { w: 340, h: 460 }, load: () => import('./games/Blocks') },
  { id: 'solitaire', title: 'Solitaire', icon: 'cards', singleton: true, resizable: true, placement: 'center', defaultSize: { w: 620, h: 560 }, minSize: { w: 320, h: 400 }, load: () => import('./solitaire/Solitaire') },
  { id: 'ttplayer', title: '千千静听', icon: 'cd', singleton: true, chrome: 'custom', resizable: false, autoSize: true, keepSizeOnMobile: true, placement: 'right', defaultSize: { w: 340, h: 420 }, load: () => import('./ttplayer/TTPlayer') },
  { id: 'qq', title: 'QQ2008', icon: 'qq', singleton: true, chrome: 'custom', resizable: false, autoSize: true, keepSizeOnMobile: true, placement: 'center', defaultSize: { w: 330, h: 250 }, load: () => import('./qq/QQLogin') },
  { id: 'qqpanel', title: 'QQ2008', icon: 'qq', singleton: true, chrome: 'custom', dockable: true, initialDock: 'top', keepSizeOnMobile: true, placement: 'right', defaultSize: { w: 232, h: 560 }, minSize: { w: 200, h: 360 }, load: () => import('./qq/QQPanel') },
  { id: 'qzone', title: 'QQ空间', icon: 'qq', resizable: true, defaultSize: { w: 980, h: 640 }, minSize: { w: 420, h: 360 }, load: () => import('./qzone/Qzone') },
  { id: 'farm', title: 'QQ农场', icon: 'farm', singleton: true, resizable: true, defaultSize: { w: 840, h: 580 }, minSize: { w: 380, h: 380 }, load: () => import('./qzone/Farm') },
  { id: 'mole', title: '摩尔庄园', icon: 'globe', singleton: true, placement: 'center', defaultSize: { w: 545, h: 420 }, minSize: { w: 300, h: 290 }, load: () => import('./qzone/MoleGate') },
  { id: 'parking', title: '抢车位', icon: 'car', singleton: true, resizable: true, defaultSize: { w: 760, h: 520 }, minSize: { w: 380, h: 380 }, load: () => import('./qzone/Parking') },
  { id: 'qqchat', title: '与 聊天中', icon: 'qq', chrome: 'custom', placement: 'center', defaultSize: { w: 540, h: 480 }, minSize: { w: 420, h: 380 }, load: () => import('./qq/QQChat') },
  { id: 'run', title: 'Run', icon: 'run', singleton: true, chrome: 'dialog', help: true, resizable: false, autoSize: true, keepSizeOnMobile: true, defaultSize: { w: 347, h: 178 }, load: () => import('./system/Run') },
  { id: 'msgbox', title: 'Lewis 2000', icon: 'info', chrome: 'dialog', resizable: false, autoSize: true, keepSizeOnMobile: true, placement: 'center', defaultSize: { w: 320, h: 130 }, load: () => import('./system/MsgBox') },
]

export const APP_MAP: Readonly<Record<string, AppManifest>> = Object.fromEntries(APPS.map((app) => [app.id, app]))
