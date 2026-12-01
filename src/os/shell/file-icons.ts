import { extname, type FsNode } from '../fs/fs'

const BY_PATH: Record<string,string> = { 'My Network Places': 'network', 'My Computer': 'computer', 'Recycle Bin': 'recycle' }

const BY_EXT: Record<string, string> = {
  txt: 'notepad',
  ini: 'notepad',
  log: 'notepad',
  bat: 'dos',
  sys: 'document',
  md: 'notepad',
  htm: 'globe',
  html: 'globe',
  url: 'globe',
  doc: 'resume',
  mp3: 'cd',
  exe: 'run',
  com: 'dos',
}

export function iconFor(node: FsNode, binFull = false): string {
  if (node.icon === 'recycle') return binFull ? 'recycleFull' : 'recycle'
  if (node.icon) return node.icon
  if (node.type === 'dir') return 'folder'
  return BY_EXT[extname(node.name)] ?? 'document'
}
