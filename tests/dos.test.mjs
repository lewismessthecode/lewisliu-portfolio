import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load, memoryStorage } from './helpers.mjs'

const { runDos, shortName, createFs, buildTree } = load(`
  export { runDos, shortName } from './src/apps/dos/commands.ts'
  export { createFs } from './src/os/fs/fs.ts'
  export { buildTree } from './src/os/fs/tree.ts'
`)

const data = {
  about: '', skills: [{ category: 'Software', items: ['TypeScript'] }],
  projects: [{ title: 'Folio', description: 'Reader', tags: ['x'], body: '# Folio', featuredOrder: 1 }],
  garden: [{ slug: 'a', title: 'A note', date: '2024-01-01', tags: [], type: 'note', body: 'text' }],
  contact: { email: 'e', github: 'g', twitter: 't' }, resume: '',
}

function session() {
  const fs = createFs(buildTree(data, []), memoryStorage())
  const launched = []
  const out = []
  const os = { fs, data, launch: (app, opts) => launched.push([app, opts]), openPath: (p) => launched.push(['open', p]) }
  const s = { cwd: 'C:\\WINNT', os, print: (t) => out.push(t), clear: () => (out.length = 0), exit: () => out.push('<exit>') }
  return { s, out, launched, fs }
}

test('8.3 short names', () => {
  assert.deepEqual(shortName('README.TXT', false), { stem: 'README', ext: 'TXT' })
  assert.deepEqual(shortName('My Documents', true), { stem: 'MYDOCU~1', ext: '' })
  assert.deepEqual(shortName('Ship It! Pinball.lnk', false), { stem: 'SHIPIT~1', ext: 'LNK' })
})

test('CD and DIR walk the shared file system', () => {
  const { s, out } = session()
  runDos(s, 'cd ..')
  assert.equal(s.cwd, 'C:\\')
  runDos(s, 'cd "my documents\\projects"')
  assert.equal(s.cwd, 'C:\\My Documents\\Projects')
  runDos(s, 'dir')
  assert.match(out.at(-1), /Directory of C:\\My Documents\\Projects/)
  assert.match(out.at(-1), /FOLIO\s+HTM/)
  runDos(s, 'cd nowhere')
  assert.equal(out.at(-1), 'Invalid directory')
})

test('TYPE prints text files and refuses programs', () => {
  const { s, out } = session()
  runDos(s, 'type \\boot.ini')
  assert.match(out.at(-1), /Lewis 2000 Professional/)
  runDos(s, 'type notepad.exe')
  assert.match(out.at(-1), /cannot be run in DOS mode/)
})

test('MD / DEL obey write protection', () => {
  const { s, out, fs } = session()
  runDos(s, 'md junk')
  assert.match(out.at(-1), /write-protected/)
  s.cwd = 'C:\\My Documents'
  runDos(s, 'md junk')
  assert.equal(fs.stat('C:\\My Documents\\junk').type, 'dir')
  runDos(s, 'del junk')
  assert.equal(fs.exists('C:\\My Documents\\junk'), false)
})

test('program names launch apps; unknown commands error', () => {
  const { s, out, launched } = session()
  runDos(s, 'winmine')
  runDos(s, 'start pinball')
  assert.deepEqual(launched.map((l) => l[0]), ['minesweeper', 'pinball'])
  runDos(s, 'frobnicate')
  assert.equal(out.at(-1), 'Bad command or file name')
})

test('portfolio commands print profile content', () => {
  const { s, out } = session()
  runDos(s, 'projects')
  assert.match(out.at(-1), /Folio\s+Reader/)
  runDos(s, 'skills')
  assert.match(out.at(-1), /TypeScript/)
})
