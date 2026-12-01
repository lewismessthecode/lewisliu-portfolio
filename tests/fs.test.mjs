import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load, memoryStorage } from './helpers.mjs'

const fsMod = load(`export * from './src/os/fs/fs.ts'`)
const { createFs, normalize, parentOf, basename, displayName, isWritable } = fsMod

const tree = {
  type: 'dir', name: 'C:', children: [
    { type: 'dir', name: 'My Documents', children: [{ type: 'file', name: 'README.TXT', content: 'hello', readonly: true }] },
    { type: 'dir', name: 'WINDOWS', children: [{ type: 'dir', name: 'Desktop', children: [] }, { type: 'file', name: 'WIN.INI', content: '[windows]', readonly: true }] },
  ],
}
const make = (storage = memoryStorage()) => {
  const fs = createFs(tree, storage)
  fs.hydrate()
  return fs
}

test('paths normalise like DOS', () => {
  assert.equal(normalize('c:/windows//desktop/'), 'C:\\windows\\desktop')
  assert.equal(normalize('C:\\WINDOWS\\..\\My Documents\\.'), 'C:\\My Documents')
  assert.equal(normalize('\\'), 'C:\\')
  assert.equal(parentOf('C:\\WINDOWS\\WIN.INI'), 'C:\\WINDOWS')
  assert.equal(parentOf('C:\\WINDOWS'), 'C:\\')
  assert.equal(basename('C:\\WINDOWS\\WIN.INI'), 'WIN.INI')
})

test('lookups are case-insensitive', () => {
  const fs = make()
  assert.equal(fs.read('c:\\my documents\\readme.txt'), 'hello')
  assert.equal(fs.stat('C:\\windows').type, 'dir')
})

test('user files can be written only in My Documents and on the Desktop', () => {
  const fs = make()
  assert.equal(isWritable('C:\\My Documents\\x.txt'), true)
  assert.equal(isWritable('C:\\WINDOWS\\Desktop\\x.txt'), true)
  assert.equal(isWritable('C:\\WINDOWS\\x.txt'), false)
  assert.throws(() => fs.write('C:\\WINDOWS\\WIN.INI', 'pwned'), /write-protected/)
  fs.write('C:\\My Documents\\notes.txt', 'abc')
  assert.equal(fs.read('C:\\My Documents\\notes.txt'), 'abc')
  assert.ok(fs.list('C:\\My Documents').some((n) => n.name === 'notes.txt'))
})

test('static files cannot be deleted or renamed; user files can', () => {
  const fs = make()
  assert.throws(() => fs.remove('C:\\My Documents\\README.TXT'), /read-only/)
  fs.mkdir('C:\\WINDOWS\\Desktop\\Stuff')
  fs.write('C:\\WINDOWS\\Desktop\\Stuff\\a.txt', '1')
  const renamed = fs.rename('C:\\WINDOWS\\Desktop\\Stuff', 'Things')
  assert.equal(renamed, 'C:\\WINDOWS\\Desktop\\Things')
  assert.equal(fs.read('C:\\WINDOWS\\Desktop\\Things\\a.txt'), '1')
  fs.remove('C:\\WINDOWS\\Desktop\\Things')
  assert.equal(fs.exists('C:\\WINDOWS\\Desktop\\Things\\a.txt'), false)
})

test('uniqueName follows the "New Folder (2)" convention', () => {
  const fs = make()
  fs.mkdir('C:\\WINDOWS\\Desktop\\New Folder')
  assert.equal(fs.uniqueName('C:\\WINDOWS\\Desktop', 'New Folder'), 'New Folder (2)')
  fs.write('C:\\WINDOWS\\Desktop\\New Text Document.txt', '')
  assert.equal(fs.uniqueName('C:\\WINDOWS\\Desktop', 'New Text Document.txt'), 'New Text Document (2).txt')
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
