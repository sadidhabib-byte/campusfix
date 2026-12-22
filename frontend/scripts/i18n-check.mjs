// Lists English phrases shown with t('…') that have no Bangla in src/i18n/bn.js, and Bangla entries no screen
// uses any more. Exits with 1 if a phrase is missing, so it can run in CI. Usage: npm run i18n:check
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC = fileURLToPath(new URL('../src/', import.meta.url))
const files = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f)
  return statSync(p).isDirectory() ? (f === 'i18n' ? [] : files(p)) : /\.jsx?$/.test(f) ? [p] : []
})

const used = new Set()
const str = String.raw`'((?:[^'\\]|\\.)*)'`
for (const file of files(SRC)) {
  const code = readFileSync(file, 'utf8')
  for (const m of code.matchAll(new RegExp(String.raw`\bt\(\s*${str}`, 'g'))) used.add(m[1])
  // t(cond ? 'A' : 'B'): the strings after the ?, not the condition's
  for (const m of code.matchAll(/\bt\([^()?]*?\?([^()]*?)[,)]/g)) for (const s of m[1].matchAll(new RegExp(str, 'g'))) used.add(s[1])
}
// Labels kept in tables and shown with t(TABLE[key])
const tables = [['lib/format.js', /export const (?:LEVEL|STATUS|EVENT|PRIORITY)_LABEL = \{([^}]*)\}/g], ['auth/roles.js', /ROLE_LABELS = \{([^}]*)\}/g],
  ['components/Layout.jsx', /label: '([^']*)'/g], ['pages/Admin.jsx', /const TABS = \[([^\]]*)\]/g]]
for (const [file, re] of tables) {
  for (const m of readFileSync(join(SRC, file), 'utf8').matchAll(re)) {
    if (re.source.startsWith('label')) used.add(m[1])
    else for (const s of m[1].matchAll(/'([^']*)'/g)) used.add(s[1])
  }
}

const { default: bn } = await import(new URL('../src/i18n/bn.js', import.meta.url))
const missing = [...used].filter((k) => !(k in bn)).sort()
const unused = Object.keys(bn).filter((k) => !used.has(k)).sort()
if (unused.length) console.log(`Not used on any screen (${unused.length}):\n  ${unused.join('\n  ')}`)
if (missing.length) {
  console.log(`Missing Bangla (${missing.length}):\n  ${missing.join('\n  ')}`)
  process.exit(1)
}
console.log(`All ${used.size} phrases have Bangla.`)
