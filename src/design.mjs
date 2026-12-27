// R3. All coordinates in mm. Model inputs are plain data, never meshes.
import { drawings } from './drawings.mjs'
export const catalog = drawings.filter((r) => r.width === 2)
export const basis = (d) => catalog.find((row) => row.id === d.drawing)
export const parentName = (d) => d.drawing || d.parent + ' W4'
export function startDXF(id, uid) {
  const r = catalog.find((row) => row.id === id)
  if (!r) throw Error('Unknown drawing ID')
  const d = newDesign(r.path === 'cubic' ? 'CUR' : 'TAP', uid)
  d.name = id
  d.drawing = id
  Object.assign(d.ge, {
    shape: r.shape,
    equal: false,
    len: r.L,
    wid: r.W,
    radius: r.r || 2,
    gap: r.gap,
    fixed: 'straight',
    linked: r.left === r.right,
    total: r.length,
  })
  for (let k of ['left', 'right'])
    Object.assign(d.ge[k], { path: r.path, t: r.t || 4, s: r[k], width: r.width })
  return d
}
export const seed = (d) => (d.drawing ? startDXF(d.drawing, d.uid) : newDesign(d.parent, d.uid))
import { examples } from './examples.mjs'
export function exampleID(d) {
  const signature = (t) => JSON.stringify({ ...t, uid: '', name: '' })
  return examples.find((t) => signature(t) === signature(d))?.uid
}
import * as lib from './ports.mjs'
import * as core from './geometry.mjs'
const pi = Math.PI,
  eps = 1e-7,
  near = (a, b) => Math.abs(a - b) < eps
export const source =
  'Compiled CFD study · pp. 372–410 and 622–642 · fine mesh · water, nominal 20 °C · 0.5 mL/min · p_out = 0 Pa gauge · no slip'
export const history = Object.freeze(
  [
    ['Full core Δp', 'Pa', '0.3509433', '0.3608461'],
    ['B–C Δp', 'Pa', '0.130480', '0.130510'],
    ['Mean WE shear', 'Pa', '0.0042833', '0.0042833'],
    ['WE shear CV', '%', '2.713', '2.754'],
    ['Near-WE speed CV', '%', '2.807', '2.845'],
    ['Mid-height speed CV', '%', '2.862', '2.881'],
    ['Low-shear WE', 'mm²', '0', '0'],
  ].map(Object.freeze),
)
export const endFields = {
  path: ['linear', 'cubic', 'abrupt'],
  t: [0.5, 7],
  s: [0.5, 6],
  width: [1, 6],
  tube: ['none', 'rect', 'round', 'obround', 'ellipse', 'circle'],
  match: [true, false],
  diam: [1, 5],
  height: [0.5, 4],
  breadth: [1, 7],
  rad: [0.05, 1.8],
  loft: [1, 8],
  lead: [1, 8],
}
export const mainFields = {
  shape: ['rectangle', 'square', 'rounded', 'circle'],
  equal: [true, false],
  len: [10, 20],
  wid: [10, 18],
  radius: [0.25, 9],
  gap: [0.5, 2.5],
  seal: [0.05, 0.2],
  fixed: ['total', 'straight'],
  total: [22, 38],
  linked: [true, false],
}
export function newDesign(parent = 'TAP', uid = 'REF', i = -1) {
  const end = () => ({
    path: parent === 'TAP' ? 'linear' : 'cubic',
    t: 4,
    s: 1,
    width: 4,
    tube: 'none',
    match: true,
    diam: 2.25,
    height: 1,
    breadth: 4,
    rad: 0.25,
    loft: 4,
    lead: 3,
  })
  return {
    parent,
    uid,
    name: parent + ' W4',
    ge: {
      shape: 'rectangle',
      equal: true,
      len: 16,
      wid: 12.25,
      radius: 2,
      gap: 1,
      seal: 0.1,
      fixed: 'total',
      total: 26,
      linked: true,
      left: end(),
      right: end(),
    },
    el: i < 0 ? { i: -1 } : lib.defaults(i),
    tap: 'side',
    pair: false,
    re: 9,
    ce: 11,
  }
}
export function select(d, i) {
  d.el = i < 0 ? { i: -1 } : lib.defaults(i)
  d.tap = 'side'
  d.pair = false
}
export function customPair(d) {
  d.pair = true
  d.el = lib.defaults(d.ce)
}
export function inputFields(d) {
  const e = d.el,
    i = e.i
  if (i < 0) return []
  if (d.pair) {
    let m = new Map(
      [...lib.controls({ ...e, i: d.re }), ...lib.controls(e)]
        .filter(
          ([k]) =>
            !['R', 'J', 'C'].includes(k) ||
            (k === 'C' && ![8, 17].includes(d.ce)) ||
            (k !== 'C' && d.re === 9),
        )
        .map((x) => [x[0], x]),
    )
    return [...m.values()]
  }
  if (i > 7) return lib.controls(e)
  let [x, w] = lib.limits(e),
    k =
      i === 6
        ? [0.3, 0.7, 0.05]
        : d.tap === 'side'
          ? e.rx > 13
            ? [18.5, 20.5, 0.1]
            : [5.5, 7.5, 0.1]
          : e.rx > 13
            ? [20.5, 22.5, 0.1]
            : [3.5, 5.5, 0.1]
  return [
    [
      'x',
      i === 6 && e.mirror
        ? 'CE x from outlet datum'
        : i === 4 || i === 5
          ? 'CE centre x · right'
          : 'CE centre x',
      x,
    ],
    ['w', 'CE length along x', w],
    ['rx', 'RE junction x', k],
  ]
}
function assert(ok, why) {
  if (!ok) throw new Error(why)
}
export function validateData(d) {
  assert(
    ['TAP', 'CUR'].includes(d.parent) && typeof d.name === 'string' && d.name.length <= 48,
    'Invalid parent or name.',
  )
  let e = d.el,
    i = e.i
  assert(Number.isInteger(i) && i >= -1 && i < lib.models.length, 'Unknown electrode ID.')
  assert(
    ['roof', 'floor', 'side'].includes(d.tap) && ((i >= 0 && i <= 5) || d.tap === 'side'),
    'Unsupported tap.',
  )
  assert(
    [9, 11, 14].includes(d.re) &&
      [8, 9, 11, 12, 14, 16, 17].includes(d.ce) &&
      typeof d.pair === 'boolean' &&
      (!d.pair || i === d.ce),
    'Unsupported module combination.',
  )
  const test = (x, r, k) =>
    assert(
      typeof r[0] === 'number' && r.length === 2
        ? Number.isFinite(x) && x >= r[0] - eps && x <= r[1] + eps
        : r.includes(x),
      'Outside the design range · ' + k,
    )
  const exact = (s, t) =>
    assert(
      s &&
        Object.keys(s).length === Object.keys(t).length &&
        Object.keys(t).every((k) => Object.hasOwn(s, k)),
      'Unexpected or missing parameter.',
    )
  let def = newDesign(d.parent, 'REF', i)
  if (Object.hasOwn(d, 'drawing')) {
    assert(!!basis(d) && seed(d).parent === d.parent, 'Unrecognised DXF parent.')
    def.drawing = d.drawing
  }
  exact(d, def)
  exact(d.ge, def.ge)
  exact(e, def.el)
  for (let [k, v] of Object.entries(mainFields)) test(d.ge[k], v, k)
  for (let key of ['left', 'right']) {
    exact(d.ge[key], endFields)
    for (let [k, v] of Object.entries(endFields)) test(d.ge[key][k], v, k)
  }
  let m = new Map(inputFields(d).map(([k, l, r]) => [k, r.slice(0, 2)]))
  for (let [k, v] of Object.entries(e))
    test(v, m.get(k) || (i === 6 && k === 'mirror' ? [true, false] : [def.el[k]]), k)
}
export function changes(d) {
  const a = seed(d),
    diff = {}
  select(a, d.el.i)
  function visit(p, q, key) {
    for (let [k, v] of Object.entries(p)) {
      if (['name', 'uid'].includes(k)) continue
      if (typeof v === 'object') visit(v, q[k], key + k + '.')
      else if (v !== q[k]) diff[key + k] = [q[k], v]
    }
  }
  visit(d, a, '')
  if (d.el.i >= 0) diff.layout = ['Bare core', title(d)]
  return diff
}
export function title(d) {
  return d.pair
    ? lib.models[d.re].id + ' RE + ' + lib.models[d.ce].id + ' CE'
    : lib.models[d.el.i]?.id || 'Core'
}
export function chamber(g) {
  let r = g.shape === 'rounded' ? g.radius : 0,
    L = g.len,
    W = g.wid
  if (g.shape === 'square' || g.shape === 'circle') {
    if (g.equal) L = g.shape === 'square' ? 14 : Math.sqrt(784 / pi)
    W = L
    if (g.shape === 'circle') r = L / 2
  } else if (g.equal) W = (196 + (4 - pi) * r * r) / L
  let u = 5 - L / 2 + r,
    v = 5 - W / 2 + r
  return {
    L,
    W,
    r,
    plan: L * W - (4 - pi) * r * r,
    clear: r - Math.hypot(Math.max(0, u), Math.max(0, v)) - Math.min(0, Math.max(u, v)),
  }
}
const area = (loop) =>
  loop.reduce((s, [x, y], i) => {
    let [u, v] = loop[(i + 1) % loop.length]
    return s + (x * v - y * u) / 2
  }, 0)
const mix = (A, B, t) => A.map(([x, y], i) => [x + (B[i][0] - x) * t, y + (B[i][1] - y) * t])
const smooth = (t) => t * t * (3 - 2 * t)
function plan(g, shift = 0) {
  const { L, W, r, clear } = chamber(g),
    h = g.gap
  assert(2 * r <= Math.min(L, W) + eps, 'Corner radius exceeds half the shorter side.')
  assert(
    clear >= 0.25 - eps,
    'WE corner clearance below the 0.25 mm screening allowance. Increase the span or reduce rounding.',
  )
  assert(W <= 18 + eps, 'Chamber wider than 18 mm. Change aspect ratio or use a different frame.')
  assert(
    h - 2 * g.seal >= 0.25 - eps,
    'Rigid spacer below 0.25 mm. Increase the gap or reduce the assumed sheet thickness.',
  )
  function half(p, sign) {
    // Trim a rounded end at a finite chord to join the transition without a point neck.
    const flat = W / 2 - r,
      halfEnd =
        p.path === 'abrupt'
          ? Math.max(flat, p.width / 2)
          : Math.max(flat, (0.6 * W) / 2, p.width / 2 + 0.15)
    const dx = r ? Math.sqrt(Math.max(0, r * r - (halfEnd - flat) ** 2)) : 0
    const halfSpan = L / 2 - r + dx,
      t = p.path === 'abrupt' ? 0 : p.t
    let s = g.fixed === 'total' ? g.total / 2 - halfSpan - t : p.s
    assert(
      s >= 0.5 - eps,
      (sign < 0 ? 'Inlet' : 'Outlet') +
        ' straight below 0.5 mm. Shorten transition, increase total or fix straights.',
    )
    const join = 13 + sign * halfSpan,
      throat = join + sign * t,
      end = throat + sign * s
    let pts = [],
      push = (x, w) => {
        if (!pts.length || !near(pts.at(-1)[0], x) || !near(pts.at(-1)[1], 2 - w)) pts.push([x, 2 - w])
      }
    push(end, p.width / 2)
    push(throat, p.width / 2)
    const n = p.path === 'cubic' ? 48 : 1
    for (let i = 1; i <= n; i++)
      push(
        throat - (sign * t * i) / n,
        p.width / 2 + (halfEnd - p.width / 2) * (n === 1 ? 1 : smooth(i / n)),
      )
    if (r) {
      const start = Math.atan2(halfEnd - flat, dx)
      for (let k = 1; k <= 48 && dx > eps; k++) {
        let a = start + ((pi / 2 - start) * k) / 48
        push(13 + sign * (L / 2 - r + r * Math.cos(a)), flat + r * Math.sin(a))
      }
    }
    push(13, W / 2)
    return {
      pts,
      join,
      throat,
      end,
      s,
      t,
      width: p.width,
      height: h,
      section: p.width * h,
      path: p.path,
      joinWidth: 2 * halfEnd,
    }
  }
  let a = half(g.left, -1),
    b = half(g.linked ? g.left : g.right, 1)
  let low = a.pts.slice(0, -1).concat(b.pts.reverse())
  delete a.pts
  delete b.pts
  if (shift) {
    for (const k of ['end', 'join', 'throat']) {
      a[k] += shift
      b[k] += shift
    }
    for (let p of low) p[0] += shift
  }
  if (near(low.find((p) => near(p[0], 13 + shift))[1], 2 - W / 2) && L / 2 - r > eps)
    low = low.filter((p) => !near(p[0], 13 + shift))
  const coreVolume = area(core.profile(low)) * h
  assert(a.end <= 2.9 && b.end >= 23.1, 'Frame too short for the window and platen. Increase core length.')
  return { a, b, low, coreVolume }
}
function section(p) {
  let h = p.height,
    w = p.breadth,
    r = 0,
    A,
    type = p.tube
  if (type === 'circle') h = w = p.match ? Math.sqrt(16 / pi) : p.diam
  if (type === 'round') r = p.rad
  if (type === 'obround') r = h / 2
  if (type === 'ellipse' || type === 'circle') {
    if (p.match && type === 'ellipse') w = 16 / (pi * h)
    A = (w * h * pi) / 4
  } else {
    if (p.match) w = (4 + (4 - pi) * r * r) / h
    assert(2 * r <= Math.min(w, h) + eps, 'Terminal radius does not fit. Reduce radius or terminal height.')
    A = w * h - (4 - pi) * r * r
  }
  assert(
    w <= 7 + eps && w >= 0.6 && h <= 5,
    'Terminal width must fit 0.6–7 mm and height ≤ 5 mm. Review the adapter size.',
  )
  return { type, w, h, r, A }
}
function ring({ w, h, r, type }, z) {
  // Corresponding rays in the normalized rectangle, preserving its four exact corners.
  return Array.from({ length: 128 }, (_, i) => {
    let t = (i * pi) / 64,
      c = Math.cos(t),
      s = Math.sin(t),
      a = 1,
      b = 1 / Math.max(Math.abs(c), Math.abs(s))
    if (type === 'circle' || type === 'ellipse') b = 1
    else if (r)
      for (let k = 0; k < 40; k++) {
        let f = (a + b) / 2
        if (
          Math.hypot(
            Math.max(0, ((Math.abs(c) * f - 1) * w) / 2 + r),
            Math.max(0, ((Math.abs(s) * f - 1) * h) / 2 + r),
          ) > r
        )
          b = f
        else a = f
      }
    return [2 + (c * b * w) / 2, z + (s * b * h) / 2]
  })
}
function adapter(parts, p, x, dir, w, h) {
  let z = h / 2,
    target = section(p),
    A = ring({ w, h }, z),
    B = ring(target, z)
  let rows = [
    { a: x, loop: A },
    { a: x + dir * 0.4, loop: A },
  ]
  for (let i = 1; i <= 16; i++)
    rows.push({ a: x + dir * (0.4 + (p.loft * i) / 16), loop: mix(A, B, smooth(i / 16)) })
  let end = x + dir * (0.4 + p.loft + p.lead)
  rows.push({ a: end, loop: B })
  let volume = 0
  for (let i = 1; i < rows.length; i++) {
    let u = rows[i - 1],
      v = rows[i],
      mid = mix(u.loop, v.loop, 0.5)
    assert(area(mid) > 0.1 && area(v.loop) > 0.1, 'Blocked terminal passage.')
    volume += (Math.abs(v.a - u.a) * (area(u.loop) + 4 * area(mid) + area(v.loop))) / 6
  }
  let name = dir < 0 ? 'Inlet' : 'Outlet',
    shape = [-3, 7, z - 3.5, z + 3.5]
  function add(g, n, stations) {
    if (dir < 0) stations.reverse()
    parts.push({
      g,
      name: name + ' ' + n,
      axis: 'x',
      a: stations[0].a,
      b: stations.at(-1).a,
      shape,
      holes: [],
      stations,
      lift: 0,
      swap: true,
    })
  }
  add('fluid', 'adapter liquid', rows.slice())
  add('ports', 'loft cartridge', rows.slice(1))
  let a = Math.min(x, x + 0.4 * dir)
  parts.push({
    g: 'seals',
    name: name + ' face seal',
    axis: 'x',
    a,
    b: a + 0.4,
    shape: [-2.3, 6.3, z - 2.4, z + 2.4],
    holes: [[2 - w / 2, 2 + w / 2, 0, h]],
    lift: 0,
    swap: true,
  })
  return { ...target, x: end, volume, sampledArea: area(B) }
}
function mixModules(d, el, cur) {
  const a = lib.build({ ...el, i: d.re }, cur),
    b = lib.build({ ...el, i: d.ce }, cur)
  const endParts = (f, left) =>
    f.parts.filter((p) => (left ? lib.extent([p]).hi[0] <= eps : lib.extent([p]).lo[0] >= 26 - eps))
  let inletVolume = (i) =>
    4 * el.L + (i === 11 || i === 12 || i === 14 ? 0 : pi * (4 * el.R ** 2 - 0.65 ** 2 * el.J))
  const extension = b.extension - inletVolume(d.ce) + inletVolume(d.re)
  return {
    ...b,
    parts: [
      ...a.parts.filter((p) => {
        const v = lib.extent([p])
        return v.hi[0] > eps && v.lo[0] < 26 - eps
      }),
      ...endParts(a, true),
      ...endParts(b, false),
    ],
    p: a.p,
    ref: a.ref,
    junction: a.junction,
    liftRE: a.liftRE,
    inlet: a.inlet,
    extension,
  }
}

function geometry(d) {
  validateData(d)
  let cad = basis(d),
    g = d.ge,
    { a, b, low, coreVolume } = plan(g, cad?.dx || 0),
    c = chamber(g),
    cur = d.parent === 'CUR',
    i = d.el.i,
    m = lib.models[i],
    h = g.gap,
    z = g.seal,
    warn = []
  c.clear -= Math.abs(cad?.dx || 0)
  assert(c.clear >= 0.25 - eps, 'Registered WE margin below 0.25 mm.')
  const exact =
    !cad?.dx &&
    near(c.L, 16) &&
    near(c.W, 12.25) &&
    c.r === 0 &&
    near(h, 1) &&
    [a, b].every(
      (e) => near(e.t, 4) && near(e.width, 4) && near(e.s, 1) && e.path === (cur ? 'cubic' : 'linear'),
    )
  let shell = near(a.end, 0) && near(b.end, 26),
    standard = shell && [a, b].every((e) => near(e.width, 4)) && near(h, 1)
  const left = g.left,
    right = g.linked ? g.left : g.right,
    extra = left.tube !== 'none' || right.tube !== 'none'
  if (!shell) warn.push('Alternate body and registration required. End datums moved.')
  if (!standard && (!cad || i >= 0 || extra || !near(h, 1)))
    warn.push('Requires alternate cassette, locating stops or port faces. Recheck clamp stack.')
  if (c.clear < 0.8)
    warn.push('WE margin below 0.8 mm shoulder projection. Verify isolation and rear seal support.')
  if (
    !cad &&
    (g.shape === 'circle' || (c.r > 0 && (a.join > 13 - c.L / 2 + eps || b.join < 13 + c.L / 2 - eps)))
  )
    warn.push('Rounded ends meet finite chords. Equal plan area applies before trimming.')
  const dualExternal = [8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 20, 23].includes(i)
  const open = i < 0,
    local = i >= 0 && i < 6,
    vert = local && d.tap !== 'side'
  if (!open && !local && !dualExternal)
    assert(
      exact && near(z, 0.1),
      'This preset uses the parent W4 core. Restore core dimensions or switch to Core only.',
    )
  if (dualExternal)
    assert(
      standard,
      'These modules require 4 × 1 mm faces at x = 0 and 26. Restore the interfaces or choose Core only.',
    )
  if (extra)
    assert(
      ![13, 22].includes(i),
      'This preset owns its terminal geometry. Remove custom end modules first.',
    )
  if ((local && !vert) || [2, 3].includes(i))
    assert(
      near(h, 1) && near(z, 0.1) && near(c.W, 12.25),
      'Side pockets need the 12.25 × 1 mm chamber and 0.10 mm sheets. Try a floor or roof tap with a band CE.',
    )
  if ([6, 10].includes(i)) warn.push('Port land is too short for a verified holder. Boundary concept only.')
  if (i === 19 || i === 24)
    warn.push('Contact routing remains open. Optical and electrical qualification required.')
  if (i === 22) warn.push('System schematic. Ionic continuity, terminal and volume unknown.')
  if (i === 23) warn.push('Separated liquid. Frit transport and filling are unresolved.')
  if (i === 18) warn.push('Insulating dummy. Hydraulic comparison only.')
  let cass = exact ? undefined : { low },
    el = { ...d.el, cass },
    f
  if (open) {
    let parts = core.assembly(
      { ...core.defaults(0), skipCE: true, skipRE: true, skipPorts: true, cass },
      cur,
    )
    f = {
      parts,
      contacts: [],
      p: null,
      area: null,
      dist: null,
      ref: null,
      ratio: null,
      extension: 0,
      wet: 'Core only',
      junction: 'No RE',
    }
  } else {
    if (vert) el.tapFace = d.tap
    f = d.pair ? mixModules(d, el, cur) : lib.build(el, cur)
    if (vert) {
      let x = el.rx,
        roof = d.tap === 'roof'
      assert(
        x - a.end >= (roof ? 3.4 : 1.5) && b.end - x >= (roof ? 3.4 : 1.5),
        'RE ferrule does not clear the end or bezel. Move the tap inward.',
      )
      assert(x < 5.9 || x > 20.1, 'Reference body conflicts with the rear platen or optical opening.')
      f.p = [x, 2, roof ? h : 0]
      f.junction = 'Ø0.42 flush ' + d.tap + ' disk'
      f.liftRE = roof ? 0.51 : -0.18
      f.ref = Math.hypot(Math.max(0, 8 - x, x - 18), f.p[2])
    }
  }
  if (!exact || extra || vert)
    f.parts = f.parts.filter((p) => !p.name.endsWith(' union') || p.name === 'Round union')
  if (local) {
    let flat = (x, y) => x >= 13 - c.L / 2 + c.r + 0.05 - eps && y <= 13 + c.L / 2 - c.r - 0.05 + eps
    let stud = [a.end + 3, b.end - 3]
    let slot = (l, r) =>
      assert(
        flat(l, r) && stud.every((t) => t + 1.1 <= l || t - 1.1 >= r),
        'Side pocket runs off a flat land or through a stud. Adjust position or chamber.',
      )
    if (!vert) slot(el.rx - 0.2, el.rx + 0.2)
    f.contacts.forEach(([l, r, y, Y], j) => {
      if (m.type === 'wall') {
        slot(l, r)
        if (j && !vert) assert(el.rx + 0.3 < l || el.rx - 0.3 > r, 'CE slot overlaps the side reference.')
      } else {
        assert(l > a.end + 2.1 && r < b.end - 2.1, 'Band reaches an end or clamp. Lengthen the core.')
        if (m.type === 'floor') {
          let web = Math.max(l - 18.8, 7.2 - r)
          assert(web >= 0.095, 'CE cuts the rear coupon recess.')
          if (web < 0.35) warn.push('Thin web to sample seat. Confirm electrical isolation and machining.')
        }
        if (vert && m.type === d.tap)
          assert(
            el.rx + 1.38 < l || el.rx - 1.38 > r,
            'RE collar and CE contact need more space. Move the junction outward.',
          )
        // Interpolate at both x bounds. The chamber narrows monotonically on either side.
        for (let x of [l, r]) {
          let lo = low.filter(([v]) => v < x).at(-1),
            hi = low.find(([v]) => v >= x)
          let edge = lo[1] + ((hi[1] - lo[1]) * (x - lo[0])) / (hi[0] - lo[0])
          assert(
            edge < y - 0.05 && 4 - edge > Y + 0.05,
            'CE would leave the wet chamber. Increase plan dimensions or reduce the band.',
          )
        }
      }
    })
    if (m.type === 'roof') {
      f.contacts.forEach((x) => (x[4] = x[5] = h))
      f.dist = Math.min(...f.contacts.map(([l, r]) => Math.hypot(Math.max(l - 18, 8 - r, 0), h)))
    }
  }
  for (let p of f.parts) {
    if (p.name === 'W4 parent') p.name = exact ? d.parent + ' W4 core' : 'Exploratory core'
    if (p.axis === 'z' && (local || open || dualExternal)) {
      // Only remap core datums. External modules have independent coordinates.
      if (dualExternal && ['Top sheet', 'Bottom sheet', 'Spacer land'].indexOf(p.name) < 0) continue
      const shift = (v) => (v >= 1 ? v + h - 1 : near(v, 0.1) ? z : near(v, 0.9) ? h - z : v)
      p.a = shift(p.a)
      p.b = shift(p.b)
    }
    if (p.name === 'Spacer land') p.name = 'Cassette · rigid land'
    p.swap =
      p.g === 'ports' || p.g === 'seals' || p.name.includes('Cassette') || p.name.startsWith('Cartridge')
    assert(p.b > p.a + eps, 'Surface of zero thickness. Review the stack.')
  }
  const end = (e, opt, sign) => {
    let x = open || local ? e.end : sign < 0 ? f.inlet : f.outlet
    if (i === 13) return { type: 'circle', w: el.D, h: el.D, A: (pi * el.D ** 2) / 4, x }
    if (opt.tube !== 'none') return adapter(f.parts, opt, x, sign, e.width, h)
    return { type: 'rect', x, w: e.width, h, A: e.section }
  }
  let tin = end(a, left, -1),
    tout = end(b, right, 1)
  let extension = f.extension === null ? null : f.extension + (tin.volume || 0) + (tout.volume || 0)
  let volume = extension === null ? null : coreVolume + extension,
    envelope = lib.extent(f.parts)
  if (i !== 22 && Math.max(...envelope.span.slice(0, 2)) > 50 + eps)
    warn.push('Modelled hardware exceeds the 50 mm plan target.')
  if (!open && i !== 18) assert(f.p && f.contacts.length && f.area > 0, 'Missing active contact or RE.')
  let def =
    exact &&
    !extra &&
    !vert &&
    !d.pair &&
    near(z, 0.1) &&
    JSON.stringify(d.el) === JSON.stringify(open ? { i: -1 } : lib.defaults(i))
  let unedited = !!cad && i === -1 && JSON.stringify(g) === JSON.stringify(seed(d).ge),
    sample = exampleID(d),
    matched = ['X01', 'X02', 'X03', 'X04'].includes(sample)
  let checked = matched || (def && (open || i < 8 || (!cur && lib.checked.includes(m.id))))
  return {
    ...f,
    ok: true,
    sample,
    checked,
    exact,
    unedited,
    sourceDrawing: cad?.id,
    sourceToView: cad?.move,
    layout: title(d),
    a,
    b,
    c,
    tin,
    tout,
    core: coreVolume,
    volume,
    extension,
    envelope,
    inlet: tin.x,
    outlet: tout.x,
    warnings: [...new Set(warn)],
    gap: h,
    spacer: h - 2 * z,
    sheet: z,
    interface: !shell ? 'Alternate frame' : !standard ? 'Adapt end faces / stack' : 'W4 datum',
    nominal: cad?.analyticVolume ?? 269,
    status: unedited
      ? 'Native STEP checked · sampled preview'
      : matched
        ? sample + ' · STEP read-back checked'
        : checked
          ? 'Default geometry · see CAD register'
          : 'Concept · no matching solid check',
  }
}
export function evaluate(d) {
  try {
    return geometry(d)
  } catch (error) {
    return {
      ok: false,
      error: error.message,
      parts: [],
      warnings: [],
      envelope: { lo: [0, -14, -7], hi: [26, 18, 5], span: [26, 32, 12] },
    }
  }
}
export function record(d, reference = false) {
  let f = geometry(d)
  return {
    schema: 'efc-3.0',
    baselineSource: basis(d) ? 'Compiled CFD setup pp. ' + basis(d).setupPages : source,
    units: 'mm',
    workspace: reference ? 'Reference designs' : 'Exploratory design',
    params: d,
    changesFromParentAndPreset: changes(d),
    parent: d.drawing || 'COMB-' + d.parent + '-4-FL-W4',
    datum: 'Flow +x. y = 2. WE centre (13,2,0).',
    parentVolume: f.nominal,
    WE: { x: [8, 18], y: [-3, 7], z: 0, area: 100 },
    electricalEvidence: null,
    hydraulicEvidence: reference
      ? {
          scope: 'CFD reference — core only',
          source,
          table: history.map((row) => [row[0], row[1], row[d.parent === 'TAP' ? 2 : 3]]),
        }
      : f.unedited
        ? { scope: 'Source drawing · hydraulic core only', ...basis(d) }
        : 'Not simulated',
    limitations:
      'Visual geometry. CE contact bounds can include nonactive regions. Use wet description. Hardware and materials require specification. W17 schematic. Primary volume excludes secondary.',
    geometry: f,
  }
}
