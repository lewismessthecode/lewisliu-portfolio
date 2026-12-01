import { buildSync } from 'esbuild'

/** Bundle a TypeScript entry (exports only) into a CommonJS module object for node:test. */
export function load(source) {
  const bundle = buildSync({
    stdin: { contents: source, resolveDir: process.cwd(), loader: 'ts' },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    write: false,
    logLevel: 'silent',
  }).outputFiles[0].text
  const mod = { exports: {} }
  new Function('module', 'exports', 'require', bundle)(mod, mod.exports, (id) => import.meta.resolve && require(id))
  return mod.exports
}

export function memoryStorage() {
  const data = new Map()
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    data,
  }
}
