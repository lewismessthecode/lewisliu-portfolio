import type { SiteData } from '../../lib/site-types'
import { profile } from '../../lib/profile'
import type { Track } from '../../lib/ttplayer-tracks'
import type { FsDir, FsFile, FsNode } from './fs'

export const projectSlug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const dir = (name: string, children: readonly FsNode[], extra: Partial<FsDir> = {}): FsDir => ({
  type: 'dir',
  name,
  children,
  readonly: true,
  ...extra,
})
const file = (name: string, extra: Partial<FsFile> = {}): FsFile => ({ type: 'file', name, readonly: true, ...extra })
const exe = (name: string, app: string, icon: string, props?: Record<string, unknown>): FsFile =>
  file(name, { app, icon, props })

/** 8.3-ish safe file name from a title. */
const safe = (title: string) => title.replace(/[\\/:*?"<>|]/g, '-').trim()

export const README = `README.TXT
==========

Welcome to Lewis 2000 Professional!
Built on 1997 Technology.

This computer belongs to ${profile.name}.
${profile.role}

${profile.bio}

WHAT'S ON THIS MACHINE
----------------------
  * My Portfolio ........ double-click "Portfolio" on the desktop
  * Resume.doc .......... bilingual résumé (EN / 中文)
  * QQ 2008 ............. log in and chat with a few old friends
  * TTPlayer 千千静听 .... music for coding
  * Command Prompt ...... type HELP
  * Games ............... Start > Programs > Accessories > Games

TIPS
----
  * Ctrl+Esc opens Start; Ctrl+F6 switches windows.
  * Shift+Ctrl+F6 goes backward; Alt+F4 closes the active window.
  * Right-click the desktop to create folders and text files.
    Your files are saved on this computer only.
  * Start > Settings > Control Panel > Display changes the
    wallpaper, colour scheme and screen saver.
  * Drag windows by their title bar. Double-click a title bar
    to maximize.

CONTACT
-------
  E-mail: ${profile.email}
  GitHub: https://github.com/${profile.github}
  X:      https://x.com/${profile.twitter}
`

const BOOT_INI = `[boot loader]
timeout=30
default=multi(0)disk(0)rdisk(0)partition(1)\\WINNT
[operating systems]
multi(0)disk(0)rdisk(0)partition(1)\\WINNT="Lewis 2000 Professional" /fastdetect
multi(0)disk(0)rdisk(0)partition(1)\\WINNT="Lewis 2000 Professional (born 1997)" /fastdetect /sos
`

const WIN_INI = `[windows]
load=QQ.EXE TTPLAYER.EXE
run=
NullPort=None

[Desktop]
Wallpaper=(None)
TileWallpaper=0
Pattern=(None)

[intl]
sLanguage=enu
sCountry=China
iCountry=86

[Lewis]
Coffee=Required
Bugs=Fixed (mostly)
`

export function buildTree(data: SiteData, tracks: readonly Track[]): FsDir {
  const projects = data.projects.map((project) =>
    file(`${safe(project.title)}.htm`, {
      app: 'iexplore',
      icon: 'globe',
      props: { url: `lewis://projects/${projectSlug(project.title)}` },
    }),
  )
  const writing = data.garden.map((entry) =>
    file(`${safe(entry.title)}.txt`, { content: `${entry.title}\n${'='.repeat(entry.title.length)}\n${entry.date}\n\n${entry.body.trim()}\n` }),
  )
  const music = tracks.map((track) =>
    file(`${safe(track.artist ? `${track.artist} - ${track.title}` : track.title)}.mp3`, { app: 'ttplayer', icon: 'cd', props: { url: track.url } }),
  )

  const programs = {
    iexplore: exe('IEXPLORE.EXE', 'iexplore', 'globe'),
    qq: exe('QQ.exe', 'qq', 'qq'),
    tt: exe('TTPlayer.exe', 'ttplayer', 'cd'),
    notepad: exe('NOTEPAD.EXE', 'notepad', 'notepad'),
    command: exe('CMD.EXE', 'dos', 'dos'),
    explorer: exe('EXPLORER.EXE', 'explorer', 'folderOpen'),
    winmine: exe('WINMINE.EXE', 'minesweeper', 'mine'),
    snake: exe('SNAKE.EXE', 'snake', 'snake'),
    blocks: exe('BLOCKS.EXE', 'blocks', 'blocks'),
    sol: exe('SOL.EXE', 'solitaire', 'cards'),
    qzone: exe('QZONE.EXE', 'qzone', 'qq'),
    farm: exe('FARM.EXE', 'farm', 'farm'),
    parking: exe('PARK.EXE', 'parking', 'car'),
    wordpad: exe('WORDPAD.EXE', 'wordpad', 'resume'),
    calc: exe('CALC.EXE', 'calculator', 'calc'),
    mspaint: exe('MSPAINT.EXE', 'paint', 'paint'),
    control: exe('CONTROL.EXE', 'control', 'controlPanel'),
  }

  const desktop = dir('Desktop', [
    exe('My Documents.lnk', 'explorer', 'documents', { path: 'C:\\My Documents', system: true }),
    exe('My Computer.lnk', 'explorer', 'computer', { path: 'My Computer', system: true }),
    exe('Recycle Bin.lnk', 'explorer', 'recycle', { path: 'Recycle Bin', system: true }),
    exe('My Network Places.lnk', 'explorer', 'network', { path: 'My Network Places', system: true }),
    exe('Internet Explorer.lnk', 'iexplore', 'globe', { system: true }),
    exe('Portfolio.lnk', 'iexplore', 'briefcase', { url: 'lewis://home' }),
    exe('Resume.lnk', 'wordpad', 'resume'),
    exe('QQ2008.lnk', 'qq', 'qq'),
    exe('TTPlayer.lnk', 'ttplayer', 'cd'),
    exe('Command Prompt.lnk', 'dos', 'dos'),
    file('README.TXT', { content: README, icon: 'notepad' }),
  ], { readonly: false })

  return dir('C:', [
    dir('My Documents', [
      file('ABOUT.TXT', { content: `${profile.name}\r\n${profile.bio}\r\n\r\n${profile.email}\r\nhttps://github.com/${profile.github}\r\n`, icon: 'notepad' }),
      dir('Projects', projects),
      dir('Writing', writing),
      dir('My Music', music),
      file('Resume.doc', { app: 'wordpad', icon: 'resume' }),
      file('README.TXT', { content: README, icon: 'notepad' }),
    ], { icon: 'documents', readonly: false }),
    dir('Program Files', [
      dir('Internet Explorer', [programs.iexplore]),
      dir('Tencent', [dir('QQ', [programs.qq, programs.qzone, programs.farm, programs.parking])]),
      dir('Online Services', [exe('Mole.lnk', 'mole', 'globe')]),
      dir('TTPlayer', [programs.tt]),
      dir('Accessories', [programs.wordpad, programs.calc, programs.mspaint, dir('Games', [programs.winmine, programs.sol, programs.snake, programs.blocks])]),
    ]),
    dir('Documents and Settings', [dir('Lewis', [desktop, dir('Favorites', []), dir('Start Menu', [])], { readonly: false })], { readonly: false }),
    dir('WINNT', [
      dir('system32', [programs.command, programs.notepad, programs.control]),
      programs.notepad,
      programs.explorer,
      file('WIN.INI', { content: WIN_INI }),
    ]),
    file('AUTOEXEC.BAT', { content: '' }),
    file('BOOT.INI', { content: BOOT_INI }),
    file('CONFIG.SYS', { content: '' }),
  ], { readonly: false })
}
