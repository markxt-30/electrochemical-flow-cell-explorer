import fs from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { history, source, record, newDesign } from '../src/design.mjs'
import { drawings } from '../src/drawings.mjs'
import { models } from '../src/ports.mjs'
const read = (f) => fs.readFileSync(f, 'utf8')
const baseline = JSON.parse(read('tests/r3-reference.json'))
assert.deepEqual(
  {
    source,
    history,
    layouts: models.map((m) => [m.id, m.name, m.group]),
    drawings: drawings.map(({ id, analyticVolume, shearCV, speedCV, fullDP }) => ({
      id,
      analyticVolume,
      shearCV,
      speedCV,
      fullDP,
    })),
  },
  baseline,
)
for (const parent of ['TAP', 'CUR']) {
  for (let i = -1; i < models.length; i++) {
    const d = newDesign(parent, 'REF', i),
      r = record(d, true)
    assert.equal(r.geometry.core, 269)
    assert.equal(r.WE.area, 100)
    assert.equal(r.electricalEvidence, null)
    assert.deepEqual(
      r.hydraulicEvidence.table,
      history.map((row) => [row[0], row[1], row[parent === 'TAP' ? 2 : 3]]),
    )
    assert.equal(record(d, false).hydraulicEvidence, 'Not simulated')
  }
}
const manifest = JSON.parse(read('assets/step-manifest.json'))
assert.equal(Object.keys(manifest).length, 21)
assert.deepEqual(
  fs.readdirSync('assets/step').sort(),
  Object.values(manifest)
    .map((a) => a.file)
    .sort(),
)
assert.deepEqual(fs.readdirSync('docs').sort(), ['.nojekyll', 'index.html'])
const html = read('docs/index.html')
assert.match(html, /<title>Electrochemical Flow Cell Explorer · R3<\/title>/)
assert(
  !/<(?:script|iframe|img)\b[^>]*\bsrc\s*=|<link\b[^>]*href="(?!data:)|\/\*(?:STYLE|APP)\*\//i.test(html),
)
const leak =
  /(?:[a-z]:[\\/]Users[\\/]|file:\/\/\/|https?:\/\/(?:localhost|127\.0\.0\.1)|@(?:gmail\.com|ntnu\.no)|(?:github_pat_|gh[pousr]_)[a-z0-9_]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/i
assert(!leak.test(html), 'Review absolute paths or sensitive content in output')
for (const { file, sha256 } of Object.values(manifest)) {
  const bytes = fs.readFileSync('assets/step/' + file)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, file)
  assert(!leak.test(bytes.toString()), file)
  assert(html.includes(bytes.toString('base64')), file)
}
console.log('Reference table, 17 core records, 26 layouts, static file list and 21 STEP payloads passed.')
