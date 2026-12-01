import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load, memoryStorage } from './helpers.mjs'

const { createFs } = load(`export { createFs } from './src/os/fs/fs.ts'`)
const { clipboardStore, setClipboard, pasteInto, clearClipboard } = load(`export { clipboardStore, setClipboard, pasteInto, clearClipboard } from './src/os/clipboard.ts'`)

const tree = { type: 'dir', name: 'C:', children: [{ type: 'dir', name: 'My Documents', children: [{ type: 'file', name: 'README.TXT', content: 'hi', readonly: true }] }] }
const make = () => {
  const fs = createFs(tree, memoryStorage())
  fs.hydrate()
  return fs
}
const D = 'C:\\My Documents'

test('copy creates a "副本" next to the original, recursively for folders', () => {
  const fs = make()
  fs.mkdir(`${D}\\Stuff`)
  fs.write(`${D}\\Stuff\\a.txt`, '1')
  const copy = fs.copyInto(`${D}\\Stuff`, D)
  assert.equal(copy, `${D}\\Stuff - 副本`)
  assert.equal(fs.read(`${D}\\Stuff - 副本\\a.txt`), '1')
  fs.write(`${D}\\note.txt`, 'x')
  assert.equal(fs.copyInto(`${D}\\note.txt`, D), `${D}\\note - 副本.txt`)
})

test('paste copies with the clipboard, and a cut paste moves', () => {
  const fs = make()
  fs.write(`${D}\\a.txt`, 'A')
  clearClipboard()
  setClipboard([`${D}\\a.txt`], 'copy')
  assert.equal(pasteInto(fs, D), 1)
  assert.equal(fs.read(`${D}\\a.txt`), 'A')
  assert.equal(fs.read(`${D}\\a - 副本.txt`), 'A')
  setClipboard([`${D}\\a.txt`], 'cut')
  pasteInto(fs, D)
  assert.equal(fs.exists(`${D}\\a.txt`), false, 'cut removes the source')
  assert.equal(fs.read(`${D}\\a - 副本 (2).txt`), 'A')
  assert.equal(clipboardStore.getState().paths.length, 0, 'clipboard clears after a move')
})

test('shortcuts are .lnk files that keep their target', () => {
  const fs = make()
  const lnk = fs.createShortcut(`${D}\\README.TXT`, D)
  assert.match(lnk, /README 的快捷方式\.lnk$/)
  const node = fs.stat(lnk)
  assert.equal(node.type, 'file')
  assert.equal(node.app, 'shortcut')
  assert.equal(node.props.target, `${D}\\README.TXT`)
  const copy = fs.copyInto(lnk, D)
  assert.equal(fs.stat(copy).props.target, `${D}\\README.TXT`, 'copied shortcuts still point at the target')
})

test('read-only originals can be copied but not cut', () => {
  const fs = make()
  clearClipboard()
  setClipboard([`${D}\\README.TXT`], 'copy')
  assert.equal(pasteInto(fs, D), 1)
  assert.ok(fs.exists(`${D}\\README - 副本.txt`))
  setClipboard([`${D}\\README.TXT`], 'cut')
  assert.equal(pasteInto(fs, D), 0)
  assert.ok(fs.exists(`${D}\\README.TXT`), 'the original stays put')
})
