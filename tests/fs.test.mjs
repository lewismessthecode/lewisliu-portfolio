import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load, memoryStorage } from './helpers.mjs'

const fsMod = load(`export * from './src/os/fs/fs.ts'`)
const { createFs, normalize, parentOf, basename, displayName, isWritable } = fsMod

const tree = {
  type: 'dir', name: 'C:', children: [
    { type: 'dir', name: 'My Documents', children: [{ type: 'file', name: 'README.TXT', content: 'hello', readonly: true }] },
    { type: 'dir', name: 'WINNT', children: [{ type: 'file', name: 'WIN.INI', content: '[windows]', readonly: true }] },
    { type: 'dir', name: 'Documents and Settings', children: [{ type: 'dir', name: 'Lewis', children: [{ type: 'dir', name: 'Desktop', children: [] }] }] },
  ],
}
const make = (storage = memoryStorage()) => {
  const fs = createFs(tree, storage)
  fs.hydrate()
  return fs
}

test('paths normalise like DOS', () => {
  assert.equal(normalize('c:/windows//desktop/'), 'C:\\windows\\desktop')
  assert.equal(normalize('C:\\WINNT\\..\\My Documents\\.'), 'C:\\My Documents')
  assert.equal(normalize('\\'), 'C:\\')
  assert.equal(parentOf('C:\\WINNT\\WIN.INI'), 'C:\\WINNT')
  assert.equal(parentOf('C:\\WINNT'), 'C:\\')
  assert.equal(basename('C:\\WINNT\\WIN.INI'), 'WIN.INI')
})

test('lookups are case-insensitive', () => {
  const fs = make()
  assert.equal(fs.read('c:\\my documents\\readme.txt'), 'hello')
  assert.equal(fs.stat('C:\\winnt').type, 'dir')
})

test('user files can be written only in My Documents and on the Desktop', () => {
  const fs = make()
  assert.equal(isWritable('C:\\My Documents\\x.txt'), true)
  assert.equal(isWritable('C:\\Documents and Settings\\Lewis\\Desktop\\x.txt'), true)
  assert.equal(isWritable('C:\\WINNT\\x.txt'), false)
  assert.throws(() => fs.write('C:\\WINNT\\WIN.INI', 'pwned'), /write-protected/)
  fs.write('C:\\My Documents\\notes.txt', 'abc')
  assert.equal(fs.read('C:\\My Documents\\notes.txt'), 'abc')
  assert.ok(fs.list('C:\\My Documents').some((n) => n.name === 'notes.txt'))
})

test('static files cannot be deleted or renamed; user files can', () => {
  const fs = make()
  assert.throws(() => fs.remove('C:\\My Documents\\README.TXT'), /read-only/)
  fs.mkdir('C:\\Documents and Settings\\Lewis\\Desktop\\Stuff')
  fs.write('C:\\Documents and Settings\\Lewis\\Desktop\\Stuff\\a.txt', '1')
  const renamed = fs.rename('C:\\Documents and Settings\\Lewis\\Desktop\\Stuff', 'Things')
  assert.equal(renamed, 'C:\\Documents and Settings\\Lewis\\Desktop\\Things')
  assert.equal(fs.read('C:\\Documents and Settings\\Lewis\\Desktop\\Things\\a.txt'), '1')
  fs.remove('C:\\Documents and Settings\\Lewis\\Desktop\\Things')
  assert.equal(fs.exists('C:\\Documents and Settings\\Lewis\\Desktop\\Things\\a.txt'), false)
})

test('uniqueName follows the "New Folder (2)" convention', () => {
  const fs = make()
  fs.mkdir('C:\\Documents and Settings\\Lewis\\Desktop\\New Folder')
  assert.equal(fs.uniqueName('C:\\Documents and Settings\\Lewis\\Desktop', 'New Folder'), 'New Folder (2)')
  fs.write('C:\\Documents and Settings\\Lewis\\Desktop\\New Text Document.txt', '')
  assert.equal(fs.uniqueName('C:\\Documents and Settings\\Lewis\\Desktop', 'New Text Document.txt'), 'New Text Document (2).txt')
})

test('user files persist through storage', () => {
  const storage = memoryStorage()
  make(storage).write('C:\\My Documents\\keep.txt', 'kept')
  assert.equal(make(storage).read('C:\\My Documents\\keep.txt'), 'kept')
})

test('known extensions are hidden in display names', () => {
  assert.equal(displayName({ type: 'file', name: 'QQ2008.lnk' }), 'QQ2008')
  assert.equal(displayName({ type: 'file', name: 'notes.txt' }), 'notes')
  assert.equal(displayName({ type: 'file', name: 'song.mp3' }), 'song.mp3')
})

test('delete moves items to the Recycle Bin; restore puts them back', () => {
  const fs = make()
  const desk = 'C:\\Documents and Settings\\Lewis\\Desktop'
  fs.mkdir(`${desk}\\Stuff`)
  fs.write(`${desk}\\Stuff\\a.txt`, '1')
  fs.remove(`${desk}\\Stuff`)
  assert.equal(fs.exists(`${desk}\\Stuff`), false)
  const [item] = fs.recycled()
  assert.equal(item.name, 'Stuff')
  assert.equal(item.type, 'dir')
  assert.equal(item.origin, desk)
  assert.equal(fs.list(desk).length, 0, 'recycled items are not listed in their old folder')
  assert.equal(fs.restore(item.id), `${desk}\\Stuff`)
  assert.equal(fs.read(`${desk}\\Stuff\\a.txt`), '1')
  assert.equal(fs.recycled().length, 0)
})

test('restoring onto an existing name renames, and empty purges everything', () => {
  const fs = make()
  const desk = 'C:\\Documents and Settings\\Lewis\\Desktop'
  fs.write(`${desk}\\note.txt`, 'old')
  fs.remove(`${desk}\\note.txt`)
  fs.write(`${desk}\\note.txt`, 'new')
  const restored = fs.restore(fs.recycled()[0].id)
  assert.equal(restored, `${desk}\\note (2).txt`)
  assert.equal(fs.read(restored), 'old')
  fs.remove(`${desk}\\note.txt`)
  fs.remove(restored)
  assert.equal(fs.recycled().length, 2)
  fs.emptyBin()
  assert.equal(fs.recycled().length, 0)
})

test('purge deletes permanently', () => {
  const fs = make()
  fs.write('C:\\My Documents\\gone.txt', 'x')
  fs.purge('C:\\My Documents\\gone.txt')
  assert.equal(fs.exists('C:\\My Documents\\gone.txt'), false)
  assert.equal(fs.recycled().length, 0)
})
