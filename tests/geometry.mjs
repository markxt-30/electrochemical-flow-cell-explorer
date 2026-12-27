import { examples } from '../src/examples.mjs'
import assert from 'node:assert/strict'
import { newDesign, evaluate, customPair, inputFields, record } from '../src/design.mjs'
import { models, build, defaults } from '../src/ports.mjs'
import { outline, profile } from '../src/geometry.mjs'
let passed = 0,
  rejected = 0
const equal = (x, y) => assert(Math.abs(x - y) < 1e-7, [x, y])
function run(d, ok = true) {
  const f = evaluate(d)
  if (ok === false) {
    assert(!f.ok && f.parts.length === 0)
    assert.throws(() => record(d))
    rejected++
    return
  }
  assert(f.ok, d.name + ' ' + d.el.i + ' ' + f.error)
  for (let p of f.parts) {
    assert(Number.isFinite(p.a) && p.b > p.a && p.shape.flat().every(Number.isFinite), p.name)
    if (p.stations) {
      p.stations.forEach(({ a, loop }, j) => {
        assert(!j || a > p.stations[j - 1].a)
        assert(loop.flat().every(Number.isFinite))
        const z = loop.reduce((s, [x, y], i) => {
          const [u, v] = loop[(i + 1) % loop.length]
          return s + x * v - y * u
        }, 0)
        assert(z > 0.2)
      })
    }
  }
  let wet = f.parts.find((p) => p.g === 'fluid')
  assert(wet.a === 0 && Math.abs(wet.b - f.gap) < 1e-6)
  assert(f.c.clear >= 0.25 - 1e-7 && f.spacer >= 0.25 - 1e-7)
  if (f.volume) equal(f.volume, f.core + f.extension)
  if (f.area) assert(f.dist > 0 && f.contacts.length > 0)
  passed++
  return f
}
for (let par of ['TAP', 'CUR']) {
  let bare = newDesign(par),
    snapshot = JSON.stringify(bare),
    f = run(bare)
  equal(f.core, 269)
  assert.deepEqual(f.parts.find((p) => p.g === 'fluid').shape, profile(outline(par === 'CUR')))
  for (let [i, m] of models.entries()) {
    const d = newDesign(par, 'test', i),
      f = run(d),
      q = build(defaults(i), par === 'CUR')
    for (let k of ['area', 'volume', 'inlet', 'outlet', 'ref', 'dist'])
      if (q[k] == null) assert(f[k] == null)
      else equal(q[k], f[k])
    for (let [key, , [a, b]] of inputFields(d))
      for (let v of [a, b]) {
        let x = structuredClone(d)
        x.el[key] = v
        run(x)
      }
  }
  for (let ce of [8, 9, 11, 12, 14, 16, 17])
    for (let re of [9, 11, 14]) {
      let d = newDesign(par)
      d.ce = ce
      d.re = re
      customPair(d)
      let f = run(d)
      assert(f.parts.filter((p) => p.g === 'we').length === 2)
      equal(f.area, build(defaults(ce)).area)
      assert.deepEqual(f.p, build(defaults(re)).p)
    }
  for (let shape of ['rectangle', 'rounded', 'square', 'circle'])
    for (let gap of [0.5, 1, 2, 2.5])
      for (let path of ['linear', 'cubic', 'abrupt']) {
        let d = structuredClone(bare)
        Object.assign(d.ge, { shape, gap })
        d.ge.left.path = path
        let f = run(d)
        equal(f.c.plan, 196)
        equal(f.parts.find((p) => p.g === 'glass').a, gap)
        equal(f.parts.find((p) => p.name === 'Cassette · rigid land').b, gap - 0.1)
      }
  for (let tube of ['rect', 'round', 'obround', 'ellipse', 'circle'])
    for (let linked of [true, false]) {
      let d = structuredClone(bare)
      d.ge.linked = linked
      d.ge.left.tube = tube
      let f = run(d)
      equal(f.tin.A, 4)
      equal(f.tout.A, 4)
      equal(f.inlet, -7.4)
      equal(f.outlet, linked ? 33.4 : 26)
      assert(Math.abs(f.tin.sampledArea - 4) < 0.01)
    }
  for (let tap of ['floor', 'roof'])
    for (let i of [0, 1, 2, 3, 4, 5]) {
      let d = newDesign(par, 'test', i)
      d.tap = tap
      d.el.rx = 4.5
      let f = run(d)
      equal(f.p[2], tap === 'floor' ? 0 : 1)
    }
  assert.equal(JSON.stringify(bare), snapshot)
}
for (let change of [
  (d) => Object.assign(d.ge, { shape: 'circle', equal: false, len: 14 }),
  (d) => Object.assign(d.ge, { shape: 'rounded', equal: false, wid: 11, len: 11, radius: 5 }),
  (d) => Object.assign(d.ge, { shape: 'rounded', equal: false, radius: 8 }),
  (d) => Object.assign(d.ge, { gap: 0.5, seal: 0.2 }),
  (d) => (d.ge.left.t = 7),
  (d) => (d.ge.gap = -1),
  (d) => (d.ge.left.width = 0),
  (d) => Object.assign(d.ge.left, { tube: 'round', rad: 1.5 }),
  (d) => Object.assign(d.ge.left, { tube: 'ellipse', height: 0.5 }),
  (d) => (d.ge.left.tube = 'fake'),
  (d) => (d.el = { i: 99 }),
  (d) => {
    d.el = defaults(3)
    d.ge.shape = 'circle'
  },
  (d) => {
    d.el = defaults(11)
    d.ge.gap = 2
  },
  (d) => {
    d.el = defaults(13)
    d.ge.left.tube = 'circle'
  },
  (d) => {
    d.el = defaults(4)
    d.ge.shape = 'square'
    d.ge.equal = false
    d.ge.len = 11
    d.tap = 'roof'
    d.el.rx = 4.5
  },
  (d) => {
    d.el = defaults(10)
    d.ge.fixed = 'straight'
    d.ge.left.s = 3
  },
  (d) => {
    d.el = defaults(11)
    d.el.C = 19
  },
  (d) => {
    d.el = defaults(7)
    d.el.x = NaN
  },
]) {
  let d = newDesign()
  change(d)
  if (evaluate(d).ok) console.log('Unexpected', String(change))
  run(d, false)
}
let cases = []
for (let [id, name, i] of [
  ['X01', 'Square W10B', 11],
  ['X02', 'Rounded W10B', 11],
  ['X03', 'Deep gap W01 floor tap', 0],
  ['X04', 'Circular W10B', 11],
  ['X05', 'Round terminal pair', -1],
  ['X06', 'Independent ends', -1],
]) {
  let d = newDesign('TAP', id, i)
  d.name = name
  if (id === 'X01') d.ge.shape = 'square'
  if (id === 'X02') d.ge.shape = 'rounded'
  if (id === 'X03') {
    d.el.rx = 4.5
    d.tap = 'floor'
    d.ge.gap = 2
  }
  if (id === 'X04') d.ge.shape = 'circle'
  if (id === 'X05') d.ge.left.tube = 'circle'
  if (id === 'X06') {
    d.ge.linked = false
    d.ge.right.s = 3
    d.ge.right.path = 'abrupt'
    d.ge.left.path = 'cubic'
    d.ge.right.tube = 'obround'
    d.ge.left.tube = 'ellipse'
    d.ge.fixed = 'straight'
  }
  const f = run(d)
  console.log(id, name, f.core, f.volume, f.envelope.span)
  cases.push({ id, ...d, metrics: f, parts: f.parts })
}
let msg =
  passed +
  ' valid inputs and ' +
  rejected +
  ' expected rejections. Includes both W4 parents, all 26 presets, individual electrode limits, 42 paired cases, chamber families, gap, path, terminal sections and six examples.'
console.log(msg)
assert.deepEqual(
  cases.map(({ id, parts, metrics, ...params }) => params),
  examples,
)
