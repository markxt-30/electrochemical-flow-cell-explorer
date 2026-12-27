import { drawings } from '../src/drawings.mjs'
import { startDXF, newDesign, evaluate, record, catalog } from '../src/design.mjs'
import assert from 'node:assert/strict'
const close = (a, b, t = 1e-6) => assert(Math.abs(a - b) < t, [a, b])
for (const row of drawings) {
  const w4 = row.width === 4
  const d = w4 ? newDesign(row.path === 'cubic' ? 'CUR' : 'TAP') : startDXF(row.id, 'V')
  const f = evaluate(d)
  assert(f.ok, row.id + f.error)
  close(f.core, row.analyticVolume, row.r ? 0.03 : 1e-6)
  close(f.a.end, row.move[0])
  close(f.b.end, row.length + row.move[0])
  close(f.a.section, row.width)
  close(f.b.section, row.width)
  close(f.gap, row.gap)
  close(f.a.s, row.left)
  close(f.b.s, row.right)
  close(f.a.t, row.t)
  close(f.c.W, row.W)
  close(f.c.L, row.L)
  close(f.c.r, row.r)
  close(row.WE[0] + row.move[0], 8)
  close(row.WE[1] + row.move[0], 18)
  close(row.WE[2] + row.move[1], -3)
  close(row.WE[3] + row.move[1], 7)
  let liquid = f.parts.find((o) => o.g === 'fluid')
  for (let cubic of row.curves) {
    for (let i = 0; i <= 48; i++) {
      let t = i / 48,
        u = 1 - t
      let point = row.move.map(
        (v, j) =>
          v +
          u ** 3 * cubic[0][j] +
          3 * u * u * t * cubic[1][j] +
          3 * u * t * t * cubic[2][j] +
          t ** 3 * cubic[3][j],
      )
      assert(liquid.shape.some((q) => Math.hypot(q[0] - point[0], q[1] - point[1]) < 1e-6))
    }
  }
  if (row.r)
    for (let [x, y] of liquid.shape) {
      if (x < f.a.join - 1e-6 || x > f.b.join + 1e-6) continue
      let dx = Math.abs(x - 13) - f.c.L / 2 + row.r,
        dy = Math.abs(y - 2) - f.c.W / 2 + row.r
      if (dx > 1e-7 && dy > 1e-7) close(Math.hypot(dx, dy), row.r)
    }
  if (!w4) {
    assert(record(d).hydraulicEvidence.fullDP === row.fullDP)
    d.ge.gap = 2
    assert.equal(record(d).hydraulicEvidence, 'Not simulated')
  }
}
console.log(catalog.length, 'drawing presets plus both W4 references verified.')
