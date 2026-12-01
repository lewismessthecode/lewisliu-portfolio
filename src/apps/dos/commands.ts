import { basename, displayName, extname, isWritable, join, normalize, parentOf, type FsNode } from '../../os/fs/fs'
import type { Os } from '../../os/kernel'
import { profile } from '../../lib/profile'
import { PROGRAMS, resolveCommand } from '../system/commands'

export interface DosSession {
  cwd: string
  readonly os: Os
  print(text: string, tone?: 'err' | 'hi'): void
  clear(): void
  exit(): void
}

const pad = (s: string, n: number) => (s.length >= n ? s.slice(0, n) : s + ' '.repeat(n - s.length))
const lpad = (s: string, n: number) => (s.length >= n ? s : ' '.repeat(n - s.length) + s)
const num = (n: number) => n.toLocaleString('en-US')

export function shortName(name: string, isDir: boolean): { stem: string; ext: string } {
  const clean = name.toUpperCase().replace(/[^A-Z0-9._~!-]/g, '')
  const ext = isDir ? '' : extname(name).toUpperCase().slice(0, 3)
  let stem = (isDir || !ext ? clean : clean.slice(0, clean.lastIndexOf('.'))).replace(/\./g, '')
  if (stem.length > 8 || stem !== stem.trim()) stem = `${stem.slice(0, 6)}~1`
  return { stem: stem || '~1', ext }
}

function stamp(): string {
  return '12-01-98  3:47p'
}

function sizeOf(node: FsNode): number {
  if (node.type === 'dir') return 0
  return node.content?.length ?? (node.app ? 58_368 + node.name.length * 1024 : 512)
}

/** Map a case-insensitive path to the names as stored in the file system. */
export function canonical(os: Os, path: string): string {
  const parts = normalize(path).split('\\').filter(Boolean)
  let out = parts[0]
  for (const part of parts.slice(1)) {
    const hit = os.fs.list(out.length === 2 ? `${out}\\` : out).find((n) => n.name.toLowerCase() === part.toLowerCase())
    out = `${out}\\${hit?.name ?? part}`
  }
  return parts.length === 1 ? `${out}\\` : out
}

export function resolvePath(cwd: string, arg: string): string {
  if (/^[a-z]:/i.test(arg)) return normalize(arg)
  if (arg.startsWith('\\')) return normalize(`C:${arg}`)
  return normalize(`${cwd}\\${arg}`)
}

function help(s: DosSession) {
  s.print(
    [
      'For more information on a specific command, type HELP command-name',
      '',
      'CD       Displays the name of or changes the current directory.',
      'CLS      Clears the screen.',
      'DATE     Displays the date.',
      'DEL      Deletes one or more files.',
      'DIR      Displays a list of files and subdirectories in a directory.',
      'ECHO     Displays messages.',
      'EDIT     Opens a file in Notepad.',
      'EXIT     Quits the MS-DOS Prompt.',
      'MD       Creates a directory.',
      'REN      Renames a file or directory.',
      'START    Starts a program, document or folder.',
      'TIME     Displays the time.',
      'TYPE     Displays the contents of a text file.',
      'VER      Displays the Lewis 2000 version.',
      '',
      'Lewis-specific:',
      'ABOUT    Who is Lewis?          PROJECTS  List projects',
      'SKILLS   Tools of the trade     CONTACT   Get in touch',
      'RESUME   Open Resume.doc        WHOAMI    Current user',
      '',
      'You can also type a program name: NOTEPAD, WINMINE, PINBALL, QQ ...',
    ].join('\n'),
  )
}

function dir(s: DosSession, arg?: string) {
  const target = arg ? resolvePath(s.cwd, arg) : s.cwd
  const node = s.os.fs.stat(target)
  if (!node || node.type !== 'dir') {
    s.print('File not found', 'err')
    return
  }
  const list = s.os.fs.list(target)
  const lines = [' Volume in drive C is LEWIS98', ' Volume Serial Number is 1998-0815', ` Directory of ${target}`, '']
  if (target.length > 3) {
    lines.push(`${pad('.', 13)}<DIR>        ${stamp()} .`)
    lines.push(`${pad('..', 13)}<DIR>        ${stamp()} ..`)
  }
  let files = 0
  let bytes = 0
  let dirs = target.length > 3 ? 2 : 0
  for (const n of list) {
    const { stem, ext } = shortName(n.name, n.type === 'dir')
    const size = sizeOf(n)
    if (n.type === 'dir') dirs++
    else {
      files++
      bytes += size
    }
    lines.push(`${pad(stem, 9)}${pad(ext, 4)}${n.type === 'dir' ? '<DIR>        ' : lpad(num(size), 12) + ' '}${stamp()} ${n.name}`)
  }
  lines.push(`${lpad(String(files), 9)} file(s)${lpad(num(bytes), 15)} bytes`)
  lines.push(`${lpad(String(dirs), 9)} dir(s)   ${lpad(num(1_073_741_824 - bytes * 7), 15)} bytes free`)
  s.print(lines.join('\n'))
}

export function runDos(s: DosSession, raw: string): void {
  const line = raw.trim()
  if (!line) return
  const driveSwitch = /^([a-z]):$/i.exec(line)
  if (driveSwitch) {
    if (driveSwitch[1].toLowerCase() === 'c') s.cwd = 'C:\\'
    else s.print(`Not ready reading drive ${driveSwitch[1].toUpperCase()}\nAbort, Retry, Fail?F`, 'err')
    return
  }
  const [head, ...rest] = line.split(/\s+/)
  const cmd = head.toLowerCase()
  const arg = rest.join(' ').replace(/^"|"$/g, '')
  const { os } = s

  switch (cmd) {
    case 'help':
    case '/?':
      return help(s)
    case 'cls':
      return s.clear()
    case 'ver':
      return s.print('\nLewis 2000 [Version 5.00.1997]\n')
    case 'date':
      return s.print(`Current date is ${new Date().toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit' })}`)
    case 'time':
      return s.print(`Current time is ${new Date().toLocaleTimeString('en-US')}`)
    case 'echo':
      return s.print(arg || 'ECHO is on')
    case 'exit':
      return s.exit()
    case 'cd':
    case 'chdir':
    case 'cd..':
    case 'cd\\': {
      const target = cmd === 'cd..' ? '..' : cmd === 'cd\\' ? '\\' : arg
      if (!target) return s.print(s.cwd)
      const next = resolvePath(s.cwd, target)
      const node = os.fs.stat(next)
      if (!node || node.type !== 'dir') return s.print('Invalid directory', 'err')
      s.cwd = canonical(os, next)
      return
    }
    case 'dir':
      return dir(s, arg || undefined)
    case 'type': {
      if (!arg) return s.print('Required parameter missing', 'err')
      const node = os.fs.stat(resolvePath(s.cwd, arg))
      if (!node) return s.print('File not found', 'err')
      if (node.type === 'dir') return s.print('Access denied', 'err')
      if (node.content === undefined) return s.print('This program cannot be run in DOS mode.', 'err')
      return s.print(node.content)
    }
    case 'edit':
    case 'notepad': {
      if (!arg) return void os.launch('notepad', { key: `new-${Date.now()}` })
      const target = resolvePath(s.cwd, arg)
      if (!os.fs.exists(target) && isWritable(target)) os.fs.write(target, '')
      return void os.launch('notepad', { key: target.toLowerCase(), props: { path: target } })
    }
    case 'md':
    case 'mkdir':
      try {
        os.fs.mkdir(resolvePath(s.cwd, arg))
      } catch (error) {
        s.print((error as Error).message, 'err')
      }
      return
    case 'del':
    case 'erase':
    case 'rd':
    case 'rmdir':
      try {
        os.fs.remove(resolvePath(s.cwd, arg))
      } catch (error) {
        s.print((error as Error).message, 'err')
      }
      return
    case 'ren':
    case 'rename': {
      const [from, to] = rest
      if (!from || !to) return s.print('Required parameter missing', 'err')
      try {
        os.fs.rename(resolvePath(s.cwd, from), to)
      } catch (error) {
        s.print((error as Error).message, 'err')
      }
      return
    }
    case 'start':
      if (!arg) return s.print('Required parameter missing', 'err')
      if (!resolveCommand(os, /^[a-z]:|^\\/i.test(arg) || PROGRAMS[arg.toLowerCase().replace(/\.(exe|com)$/, '')] || /^https?:/i.test(arg) ? arg : resolvePath(s.cwd, arg)))
        s.print(`Bad command or file name`, 'err')
      return
    case 'about':
    case 'whois':
      return s.print(`\n  ${profile.name}\n  ${profile.role}\n\n  ${wrapText(profile.bio, 70).join('\n  ')}\n`)
    case 'whoami':
      return s.print('lewis98\\lewis')
    case 'skills':
      return s.print(os.data.skills.map((g) => `  ${pad(g.category, 20)} ${g.items.join(', ')}`).join('\n'))
    case 'projects':
      return s.print(
        os.data.projects.map((p) => `  ${pad(p.title, 26)} ${p.description}`).join('\n') +
          '\n\n  Type START "C:\\My Documents\\Projects\\<name>.htm" or open the Portfolio.',
      )
    case 'contact':
      return s.print(`  E-mail  ${profile.email}\n  GitHub  https://github.com/${profile.github}\n  X       https://x.com/${profile.twitter}`)
    case 'resume':
      os.launch('wordpad')
      return
    case 'garden':
    case 'writing':
      s.cwd = 'C:\\My Documents\\Writing'
      return dir(s)
    case 'win':
      return s.print('Lewis 2000 is already running.')
    case 'format':
      return s.print('Nice try. Drive C: is write-protected.', 'err')
  }

  // Programs on the PATH, or files in the current directory.
  if (resolveCommand(os, head)) return
  const local = resolvePath(s.cwd, head)
  const node = os.fs.stat(local) ?? os.fs.stat(`${local}.exe`) ?? os.fs.stat(`${local}.com`)
  if (node && node.type === 'file') {
    os.openPath(os.fs.stat(local) ? local : os.fs.stat(`${local}.exe`) ? `${local}.exe` : `${local}.com`)
    return
  }
  s.print('Bad command or file name', 'err')
}

export function wrapText(text: string, width: number): string[] {
  const out: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    if ((line + ' ' + word).trim().length > width) {
      out.push(line)
      line = word
    } else line = (line + ' ' + word).trim()
  }
  if (line) out.push(line)
  return out
}

export const promptFor = (cwd: string) => `${cwd}>`
export { basename, displayName, join, parentOf }
