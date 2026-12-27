// Bundle R3 in a single, portable HTML file. No network or system CAD tools at runtime.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { buildSync } from 'esbuild'

const read = (path) => fs.readFileSync(path, 'utf8')
const manifest = JSON.parse(read('assets/step-manifest.json'))
const assets = {}
for (const [id, { file, sha256 }] of Object.entries(manifest)) {
  assert.match(file, /^[A-Za-z0-9_-]+\.step$/)
  const bytes = fs.readFileSync('assets/step/' + file)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, file)
  assets[id] = bytes.toString('base64')
}
fs.writeFileSync('src/reference-step.mjs', 'export const assets=' + JSON.stringify(assets))
const code = buildSync({
  entryPoints: ['src/app.js'],
  bundle: true,
  write: false,
  minify: true,
  legalComments: 'inline',
  target: 'es2020',
  platform: 'browser',
}).outputFiles[0].text
const notices = ['three', 'lucide']
  .map((pkg) => pkg + '\n' + read('node_modules/' + pkg + '/LICENSE'))
  .join('\n\n')
  .replaceAll('\r\n', '\n')
assert.equal(
  read('THIRD-PARTY-NOTICES.txt').trim(),
  notices.trim(),
  'Review changed third-party licence notices.',
)
const html = read('src/shell.html')
  .replace('<head>', () => '<head><!--\n' + notices + '\n-->')
  .replace('/*STYLE*/', () => read('src/view.css'))
  .replace('/*APP*/', () => code.replace(/<\/script/gi, '<\\/script'))
fs.mkdirSync('docs', { recursive: true })
fs.writeFileSync('docs/.nojekyll', '')
fs.writeFileSync('docs/index.html', html)
console.log('Built docs/index.html with', Object.keys(assets).length, 'liquid STEP downloads.')
