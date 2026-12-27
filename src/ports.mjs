// Revision 2. All dimensions mm. An assembly and its metrics come from the same construction.
import * as base from './geometry.mjs'
export const groups = {
  ...base.groups,
  barrier: [
    'Separator / blank',
    '#d59345',
    'Amber separates a passive dummy or frit from the active CE. No assumed separator transport properties.',
  ],
  other: [
    'Secondary liquid',
    '#b283cb',
    'Separate liquid in the CE compartment. Frit porosity and filling liquid are excluded.',
  ],
}
export const limits = base.limits
const port = 'Port adapters',
  bay = 'Compartments',
  opt = 'Peripheral & optical',
  remote = 'Remote & sensing'
const add = [
  [
    'W09A',
    'Twin tees',
    port,
    'Both branches are blind. Gas and reaction products can collect around the return.',
  ],
  [
    'W09B',
    'Tee + swept foil',
    port,
    'Same inlet tee as W09A. The downstream flush foil sees through-flow. Check CE loading and seal edges.',
  ],
  [
    'W10A',
    'Direct floor pair',
    port,
    'Numerical idealisation. The RE aperture is in the inlet floor. Only 0.125 mm remains at either CE end. No holder space established.',
  ],
  [
    'W10B',
    'Flush adapter pair',
    port,
    'Two replaceable 4 × 1 passages. The wetted faces are flush with their floors. Check the back seals.',
  ],
  [
    'W10C',
    'Roof return',
    port,
    'W10B rotated on the CE side only. Check gas adhesion to the roof and access from above.',
  ],
  [
    'W11A',
    'Circular sleeve',
    port,
    'External 3D lofts only. RE taps the rectangular leg of the inlet union. Validate the actual tube ID and sleeve contact.',
  ],
  [
    'W11B',
    'Rectangular liner',
    port,
    'All four inner walls of the liner are active. Mask the ends and isolate both mating joints.',
  ],
  [
    'W12',
    'Integral pockets',
    bay,
    'A narrow liquid neck leads to an inset RE well. The capped CE pocket is blind. Check venting and stagnant liquid.',
  ],
  [
    'W13A',
    'Bay · flush plate',
    bay,
    'Enlarged flow-through bay with floor CE. Compare the empty passage before attributing changes to the electrode.',
  ],
  [
    'W13B',
    'Bay · immersed rod',
    bay,
    'Liquid excludes the rod. Check wake, gas release, end loading and vertical withdrawal.',
  ],
  [
    'W13C',
    'Bay · blank control',
    bay,
    'Hydraulic control only. An insulating blank duplicates the rod displacement. No active CE or three-electrode solve.',
  ],
  [
    'W14',
    'Four sectors',
    opt,
    'Electrically tied thin sectors. Only 0.08 mm separates a lateral sector from the shoulder in plan. Routing unresolved.',
  ],
  [
    'W15',
    'Conventional probes',
    bay,
    'Larger reference well and stock-style rod envelope. Verify actual body diameter and insertion before detailing.',
  ],
  [
    'W16',
    'Local salt bridge',
    remote,
    'Small external reservoir feeds the local side junction, distinct from the downstream bay. Check fill leakage and bubbles.',
  ],
  [
    'W17',
    'Remote feed tank',
    remote,
    'System schematic only. The feed pump may interrupt ionic continuity. No known path resistance, system volume or packaging limit.',
  ],
  [
    'W18',
    'Divided return',
    bay,
    'The frit separates the second liquid. Ionic resistance, crossover, filling and gas venting remain open.',
  ],
  [
    'W19',
    'Conductive pane',
    opt,
    'Transparent film covering the WE projection. Check transmission, sheet resistance, corrosion and gas shading.',
  ],
  [
    'W20',
    'Near-edge sensing',
    remote,
    'A flush side aperture moves the sensing point. Same W01 CE. A physical projecting capillary needs its own geometry.',
  ],
]
export const models = [
  ...base.models.map((m) => ({ ...m, group: 'Core layouts' })),
  ...add.map(([id, name, group, note]) => ({ id, name, group, note, type: 'external' })),
]
export const checked = [
  'W09A',
  'W09B',
  'W10A',
  'W10B',
  'W10C',
  'W11B',
  'W12',
  'W13A',
  'W13B',
  'W13C',
  'W15',
  'W16',
  'W20',
]
export function defaults(i) {
  if (i < 8) return base.defaults(i)
  let id = models[i].id
  return {
    i,
    L: 10,
    T: 3,
    D: Math.sqrt(16 / Math.PI),
    B: 8,
    H: 4,
    C: 5,
    R: id === 'W15' ? 1.8 : 1.4,
    J: 1.7,
    P: 2.5,
    Q: 0.65,
    X: id === 'W20' ? 7.6 : 6.5,
    side: 1,
  }
}
export function controls(s) {
  let id = models[s.i].id,
    cs = []
  const field = (k, label, a, b, d) => cs.push([k, label, [a, b, d]])
  if (/W09|W10[BC]|W11B|W12|W13|W15|W18/.test(id)) field('L', 'Straight module length', 9, 14, 0.5)
  if (/W09|W13|W15|W18/.test(id)) {
    field('R', 'RE well radius', 1.2, 1.85, 0.05)
    field('J', 'RE immersion', 0.8, 3.5, 0.1)
  }
  if (/W13|W15|W16/.test(id)) {
    field('B', 'Bay width', 6, 9, 0.5)
    field('H', 'Bay height', 3.5, 5, 0.25)
    field('T', 'Each transition', 2.5, 5, 0.25)
  }
  if (/W09A|W12|W13[BC]|W15|W18/.test(id)) {
    field('Q', 'Rod radius', 0.4, 0.85, 0.05)
    field('P', 'Rod immersion', 1, 3, 0.1)
  }
  if (/W09B|W10[BC]|W11|W13A|W16/.test(id)) field('C', 'Active length', 3, 6, 0.25)
  if (id === 'W11A') field('D', 'Round bore diameter', 2, 2.8, 0.01)
  if (['W16', 'W19', 'W20', 'W14'].includes(id)) field('X', 'Local junction x', 5.6, 8, 0.1)
  return cs
}
const pi = Math.PI
// Axial sweep. Cross-sections are ruled between stations. Active sleeve has a separate exact cylinder.
function sweep(start, length, width, height, rev = false, round = false) {
  const result = [],
    norm = (i, n) => {
      let u = i / n
      return u * u * (3 - 2 * u)
    }
  for (let i = 0; i <= 12; i++) {
    let k = norm(rev ? 12 - i : i, 12),
      a = start + (length * i) / 12
    let loop = []
    if (round) {
      for (let j = 0; j < 64; j++) {
        let theta = (2 * pi * j) / 64,
          c = Math.cos(theta),
          d = Math.sin(theta),
          r = 1 / Math.max(Math.abs(c), Math.abs(d))
        loop.push([
          2 + 2 * c * r * (1 - k) + (width / 2) * c * k,
          0.5 + 0.5 * d * r * (1 - k) + (height / 2) * d * k,
        ])
      }
    } else {
      let w = 4 + (width - 4) * k,
        h = 1 + (height - 1) * k
      loop = [
        [2 - w / 2, 0],
        [2 + w / 2, 0],
        [2 + w / 2, h],
        [2 - w / 2, h],
      ]
    }
    result.push({ a, loop })
  }
  return result
}
export function extent(parts) {
  let lo = [1e3, 1e3, 1e3],
    hi = [-1e3, -1e3, -1e3]
  for (let p of parts) {
    if (p.g === 'optics') continue
    let [a, b, c, d] = p.shape
    if (Array.isArray(a)) {
      const u = p.shape.map((v) => v[0]),
        v = p.shape.map((v) => v[1])
      a = Math.min(...u)
      b = Math.max(...u)
      c = Math.min(...v)
      d = Math.max(...v)
    } else if (p.shape.length === 3) [a, b, c, d] = [a - c, a + c, b - c, b + c]
    let x = [p.a, p.b],
      u = [a, b],
      v = [c, d]
    let ranges = p.axis === 'x' ? [x, u, v] : p.axis === 'y' ? [v, x, u] : [u, v, x]
    ranges.forEach(([l, r], i) => {
      lo[i] = Math.min(lo[i], l)
      hi[i] = Math.max(hi[i], r)
    })
  }
  return { lo, hi, span: hi.map((a, i) => a - lo[i]) }
}
export function build(s, cur = false) {
  const { i } = s,
    m = models[i],
    id = m.id,
    core = 269
  if (i < 8) {
    const parts = base.assembly(s, cur),
      f = base.facts(s)
    return {
      ...f,
      parts,
      core,
      inlet: 0,
      outlet: i === 7 ? 34 : 26,
      envelope: extent(parts),
      wet: 'Rectangular contact bounds in mm',
      form: '4 × 1',
      extension: f.volume - core,
      anchor: null,
      status: cur ? 'CUR variant · concept' : 'Legacy · default TAP checked',
      section: f.contacts[0].slice(0, 2).reduce((a, b) => a + b) / 2,
      ratio: 100 / f.area,
    }
  }
  const { L, T, D, B, H, C, R, J, P, Q, X } = s
  const is = (...a) => a.includes(id)
  const local = is('W14', 'W16', 'W19', 'W20'),
    direct = is('W10A'),
    orig = direct ? 6 : 0
  let baseState = {
    ...base.defaults(orig),
    cass: s.cass,
    rx: X,
    skipRE: !local,
    skipCE: !direct && !is('W20', 'W17'),
    skipPorts: !(direct || is('W14', 'W19', 'W20')),
  }
  let parts = base.assembly(baseState, cur)
  let f = base.facts(baseState)
  let { contacts, p, area, dist } = f,
    anchor = null,
    section = 19.6,
    wet = 'Flush floor at z = 0',
    inlet = 0,
    outlet = 26,
    extension = 0,
    secondary = 0,
    form = '4 × 1',
    status = checked.includes(id) ? 'TAP solids checked · concept' : 'Visual concept',
    junction = 'Flush side aperture',
    liftCE = 0,
    liftRE = 0
  let service = 'Allow access under the platen. Confirm hose bends and lead routing.'
  function add(g, name, axis, a, b, shape, holes = [], lift = 0) {
    const obj = { g, name, axis, a, b, shape, holes, lift }
    parts.push(obj)
    return obj
  }
  const z = (g, n, a, b, t, h = [], l = 0) => add(g, n, 'z', a, b, t, h, l)
  const x = (g, n, a, b, t, h = [], l = 0) => add(g, n, 'x', a, b, t, h, l)
  const y = (g, n, a, b, t, h = [], l = 0) => add(g, n, 'y', a, b, t, h, l)
  const sides = (l, r, a = 4, b = 1, wall = 5) => {
    for (let [c, d] of [
      [2 - wall, 2 - a / 2],
      [2 + a / 2, 2 + wall],
    ])
      z('ports', 'Insulating cheek', 0, b, [l, r, c, d])
  }

  const patch = (a, b, w, z0, desc) => {
    contacts = [[a, b, 2 - w / 2, 2 + w / 2, z0, z0]]
    section = (a + b) / 2
    area = (b - a) * w
    dist = Math.hypot(Math.max(0, a - 18, 8 - b), z0)
    wet = desc
    anchor = [section, 2, z0]
  }
  function seal(end, sign) {
    let a = Math.min(end, end + sign * 0.25),
      b = a + 0.25
    x('seals', 'Adapter face gasket', a, b, [-1, 5, -1, 2], [[0, 4, 0, 1]])
    x('ports', 'Locating shoulder', a, b, [-3, 7, -2.5, 3], [[-1, 5, -1, 2]])
    // Two external retention ears and transverse pins sit outside the liquid passage.
    for (let y0 of [-4, 8]) {
      const u = sign === 1 ? end : end - 1.75
      let hole = [u + 0.875, y0, 0.38]
      z('ports', 'Clamp ear', -1.5, 2.5, [u, u + 1.75, y0 - 1, y0 + 1], [hole])
      z('bolts', 'Clamp pin', -2, 2.5, [...hole.slice(0, 2), 0.36], [], 0.4)
      z('bolts', 'Clamp head', 2.5, 3.1, [...hole.slice(0, 2), 0.67], [], 0.4)
    }
  }
  function cap(cx, top, r, g, foot, exit, body, lead = true) {
    let hole = [cx, 2, r]
    z('seals', 'Compression ferrule', top, top + 0.4, [cx, 2, r + 0.52], [hole], 0.38)
    z('ports', 'Retaining collar', top + 0.4, top + 1.25, [cx, 2, r + 0.78], [hole], 0.55)
    z(g, body, foot, exit, hole, [], 0.53)
    if (lead) z('pins', g.toUpperCase() + ' terminal', exit, exit + 1.4, [cx, 2, 0.28], [], 0.53)
  }
  function tee(left, kind) {
    let l = left ? -L : 26.25,
      r = left ? -0.25 : 26 + L,
      cx = left ? -L / 2 : 26 + L / 2,
      box = [l, r, -3, 7],
      re = kind === 're',
      integral = id === 'W12',
      div = id === 'W18' && !re
    if (left) inlet = -L
    else outlet = 26 + L
    seal(left ? 0 : 26, left ? -1 : 1)
    z('fluid', 'Main tee bore', 0, 1, [left ? -L : 26, left ? 0 : 26 + L, 0, 4])
    z('ports', 'Tee base', -3, 0, box, [], -0.17)
    sides(l, r)
    const rad = re ? R : 1.55,
      q = re ? (id === 'W15' ? 0.95 : 0.65) : Q,
      depth = re ? J : P,
      top = 5,
      tip = top - depth,
      neck = integral && re ? 0.32 : rad,
      a = integral && re ? 2.2 : div ? 1.4 : 1
    z('ports', 'Tee throat', 1, 2, box, [[cx, 2, neck]], 0.11)
    if (integral) {
      if (re) z('ports', 'Well neck', 2, 2.2, box, [[cx, 2, neck]], 0.11)
      z('ports', 'Machined well', re ? a : 2, top, box, [[cx, 2, rad]], 0.11)
    } else {
      z('ports', 'Tee side arm', 2, top, [cx, 2, rad + 0.85], [[cx, 2, rad]], 0.11)
    }
    if (div) z('barrier', 'Porous frit', 1, 1.4, [cx, 2, rad])
    if (integral && re) z('fluid', 'Junction neck', 1, a, [cx, 2, neck])
    let g = div ? 'other' : 'fluid'
    z(g, 'Blind pocket', a, tip, [cx, 2, rad])
    z(g, 'Annular liquid', tip, top, [cx, 2, rad], [[cx, 2, q]])
    z('ports', 'Well cap', top, top + 0.4, [cx, 2, rad + 0.24], [[cx, 2, q]], 0.35)
    cap(cx, top + 0.4, q, re ? 're' : 'ce', tip, re ? 12 : 7.5, re ? 'Reference probe' : 'Return rod')
    let v = pi * (rad ** 2 * (top - a) - q * q * depth)
    extension += L * 4 + (div ? 0 : v) + (integral && re ? pi * neck ** 2 * (a - 1) : 0)
    if (div) secondary = v
    if (re) {
      p = [cx, 2, tip]
      liftRE = 0.53
      junction = 'Probe end disk Ø' + q * 2 + ' in a blind well'
    } else rodMetric(cx, tip, top, q, div)
  }
  function rodMetric(cx, tip, top, q, div = false) {
    liftCE = 0.53
    anchor = [cx - q, 2, tip]
    section = cx
    area = pi * (2 * q * (top - tip) + q * q)
    dist = Math.hypot(cx - q - 18, tip)
    contacts = [[cx - q, cx + q, 2 - q, 2 + q, tip, top]]
    wet = (div ? 'Separated liquid · ' : '') + 'Rod side + end disk, radius ' + q + ' mm'
  }
  function straight(left, kind) {
    let l = left ? -L : 26.25,
      r = left ? -0.25 : 26 + L,
      cx = left ? -L / 2 : 26 + L / 2,
      box = [l, r, -3, 7],
      roof = kind === 'roof',
      re = kind === 'ref'
    if (left) inlet = -L
    else outlet = 26 + L
    seal(left ? 0 : 26, left ? -1 : 1)
    z('fluid', 'Straight adapter liquid', 0, 1, [left ? -L : 26, left ? 0 : 26 + L, 0, 4])
    extension += 4 * L
    if (kind === 'liner') {
      liner(l, r, cx, false)
      return
    }
    sides(l, r)
    let seat = re ? [cx, 2, 0.35] : [cx - C / 2, cx + C / 2, 0.4, 3.6]
    z('ports', 'Dry floor block', -3, 0, box, roof ? [] : [seat], -0.18)
    z('ports', 'Dry cover', 1, 4, box, roof ? [seat] : [], 0.2)
    if (re) {
      z('re', 'Flush sensing disk', -3, 0, seat, [], -0.18)
      z('re', 'External reference body', -11, -3, [cx, 2, 1.45], [], -0.47)
      z('seals', 'Probe gland', -4, -3, [cx, 2, 1.95], [[cx, 2, 1.45]], -0.32)
      z('pins', 'RE contact', -12.5, -11, [cx, 2, 0.35], [], -0.47)
      p = [cx, 2, 0]
      junction = 'Flush floor disk Ø0.70'
      liftRE = -0.18
    } else {
      z('ce', 'Replaceable conductive insert', roof ? 1 : -3, roof ? 4 : 0, seat, [], roof ? 0.2 : -0.18)
      patch(cx - C / 2, cx + C / 2, 3.2, roof ? 1 : 0, roof ? 'Flush roof at z = 1' : 'Flush adapter floor')
      retain(cx, roof ? 4 : -3, roof ? 1 : -1, C)
      liftCE = roof ? 0.2 : -0.18
    }
  }
  function retain(cx, at, sign, length) {
    const pass = [cx, 2, 0.43],
      w = length / 2
    for (let [l, r, g, name] of [
      [0, 0.22, 'seals', 'Insert back seal'],
      [0.22, 0.8, 'ports', 'Insulating retainer'],
    ]) {
      let h = at + sign * l
      z(
        g,
        name,
        Math.min(h, at + sign * r),
        Math.max(h, at + sign * r),
        [cx - w - 0.45, cx + w + 0.45, -0.1, 4.1],
        [pass],
        0,
      )
      parts.at(-1).lift = sign * 0.42
    }
    z(
      'pins',
      'Dry CE feedthrough',
      Math.min(at, at + 2 * sign),
      Math.max(at, at + 2 * sign),
      [cx, 2, 0.39],
      [],
      sign * 0.45,
    )
  }
  function liner(l, r, cx, circular) {
    const d = circular ? D : 1,
      ri = d / 2,
      opening = circular ? [2, 0.5, ri] : [0, 4, 0, 1],
      outer = circular
        ? [2 - ri - 0.4, 2 + ri + 0.4, 0.5 - ri - 0.4, 0.5 + ri + 0.4]
        : [-0.4, 4.4, -0.4, 1.4]
    let u = cx - C / 2,
      v = cx + C / 2
    for (let [a, b] of [
      [l, u],
      [v, r],
    ])
      x('ports', 'Insulated end collar', a, b, [-3, 7, -3, 4], [opening])
    x('ce', 'Conductive liner', u, v, outer, [opening])
    // Sliding contact on a dry annular tab at the upper side, separated from the wet lumen.
    let top = circular ? 0.5 + ri + 0.4 : 1.4
    z('ports', 'Insulated support', -3, outer[2], [u, v, -3, 7])
    for (let [l, r] of [
      [-3, outer[0]],
      [outer[1], 7],
    ])
      z('ports', 'Liner cheek', outer[2], top, [u, v, l, r])
    z('ports', 'Contact cover', top, 4, [u, v, -3, 7], [[cx, 2, 0.34]], 0.26)
    z('pins', 'Spring contact', top, 6, [cx, 2, 0.3], [], 0.39)
    // Spring touches only the dry, flat outer surface.
    section = cx
    anchor = [cx, 2, 0.5 + ri]
    area = (circular ? pi * D : 10) * C
    dist = u - 18
    contacts = [[u, v, 2 - (circular ? ri : 2), 2 + (circular ? ri : 2), 0.5 - ri, 0.5 + ri]]
    wet = circular ? 'Round bore wall · πDL, ends masked' : 'Four bore walls · 10L, ends masked'
  }
  function loft(start, len, w, h, rev = false, round = false) {
    let stations = sweep(start, len, w, h, rev, round)
    let ring = [-4, 8, -3, 7]
    for (let [g, name] of [
      ['fluid', 'Transition liquid'],
      ['ports', 'Insulated transition'],
    ]) {
      let item = x(g, name, start, start + len, ring)
      item.stations = stations
    }
    // Exact integral on each linear interval of the display tessellation.
    function area(loop) {
      return loop.reduce((s, [x, y], i) => {
        let [u, v] = loop[(i + 1) % loop.length]
        return s + (x * v - y * u) / 2
      }, 0)
    }
    stations.slice(1).forEach(({ loop }, j) => {
      let old = stations[j].loop,
        mid = loop.map(([x, y], k) => [(x + old[k][0]) / 2, (y + old[k][1]) / 2])
      extension += (len / 72) * (area(old) + 4 * area(mid) + area(loop))
    })
  }
  function sideRef(l, r, cx) {
    z('ports', 'Inlet floor', -3, 0, [l, r, -3, 7])
    z('ports', 'Inlet lid', 1, 4, [l, r, -3, 7], [], 0.22)
    z('ports', 'Inlet cheek', 0, 1, [l, r, 4, 7])
    y('ports', 'Bridge support', -3, 0, [0, 1, l, r], [[0.5, cx, 0.23]])
    y('re', 'Wall junction', -3, 0, [0.5, cx, 0.23])
    y('re', 'Reference body', -11, -3, [0.5, cx, 1.35])
    y('seals', 'Gland', -4, -3, [0.5, cx, 1.72], [[0.5, cx, 1.35]])
    y('pins', 'RE contact', -12, -11, [0.5, cx, 0.3])
    p = [cx, 0, 0.5]
    junction = 'Ø0.46 side tap on rectangular leg'
  }
  function roundPair() {
    inlet = -11
    outlet = 40
    form = 'Ø' + D.toFixed(3) + ' · ' + ((pi * D * D) / 4).toFixed(3) + ' mm²'
    seal(0, -1)
    seal(26, 1)
    sideRef(-4, -0.25, -2.2)
    z('fluid', 'Rectangular leg', 0, 1, [-4, 0, 0, 4])
    z('fluid', 'Outlet lead', 0, 1, [26, 28, 0, 4])
    x('ports', 'Outlet seat', 26.25, 28, [-3, 7, -3, 4], [[0, 4, 0, 1]])
    loft(-8, 4, D, D, true, true)
    loft(28, 4, D, D, false, true)
    let bore = [2, 0.5, D / 2]
    for (let [a, b] of [
      [-11, -8],
      [32, 40],
    ])
      x('fluid', 'Open round bore', a, b, bore)
    x('ports', 'Round union', -11, -8, [-3, 7, -3, 4], [bore])
    liner(32, 40, 36, true)
    extension += 24 + (11 * pi * D * D) / 4
  }
  function expanded(kind) {
    let a = 28 + T,
      b = a + 8,
      cx = a + 4
    outlet = b + T + 2
    seal(26, 1)
    for (let [l, r] of [
      [26, 28],
      [b + T, outlet],
    ]) {
      z('fluid', 'Bay neck', 0, 1, [l, r, 0, 4])
      x('ports', 'Neck body', l === 26 ? 26.25 : l, r, [-3, 7, -3, 4], [[0, 4, 0, 1]])
    }
    loft(28, T, B, H)
    loft(b, T, B, H, true)
    let box = [a, b, -4, 8],
      pool = [a, b, 2 - B / 2, 2 + B / 2],
      tip = H - P,
      rod = kind !== 'plate',
      blank = kind === 'blank'
    let insert = [cx - C / 2, cx + C / 2, 2 - (B - 2) / 2, 2 + (B - 2) / 2]
    sides(a, b, B, H, 6)
    z('ports', 'Bay floor', -3, 0, box, rod ? [] : [insert], -0.2)
    z('ports', 'Bay cap', H, 7, box, rod ? [[cx, 2, Q]] : [], 0.23)
    extension += 16 + 8 * H * B
    if (rod) {
      z('fluid', 'Liquid under tip', 0, tip, pool)
      z('fluid', 'Flow around shaft', tip, H, pool, [[cx, 2, Q]])
      cap(cx, 7, Q, blank ? 'barrier' : 'ce', tip, 12, blank ? 'Insulating dummy' : 'Exposed rod', !blank)
      extension -= pi * Q * Q * P
      rodMetric(cx, tip, H, Q)
      if (blank) {
        area = 0
        dist = null
        contacts = []
        anchor = null
        wet = 'Insulating dummy · flow only'
      }
    } else {
      z('fluid', 'Enlarged bay liquid', 0, H, pool)
      z('ce', 'Bay plate', -3, 0, insert, [], -0.2)
      retain(cx, -3, -1, C)
      patch(insert[0], insert[1], B - 2, 0, 'Floor plate in enlarged bay')
      liftCE = -0.2
    }
  }
  if (is('W09A', 'W09B', 'W12', 'W13A', 'W13B', 'W13C', 'W15', 'W18')) tee(true, 're')
  if (is('W09A', 'W12', 'W18')) tee(false, 'ce')
  if (is('W10B', 'W10C')) straight(true, 'ref')
  if (is('W09B', 'W10B', 'W10C')) straight(false, id === 'W10C' ? 'roof' : 'foil')
  if (id === 'W11B') {
    inlet = -L
    seal(0, -1)
    sideRef(-L, -0.25, -L / 2)
    z('fluid', 'Rectangular inlet', 0, 1, [-L, 0, 0, 4])
    extension += 4 * L
    straight(false, 'liner')
  }
  if (id === 'W11A') roundPair()
  if (is('W13A', 'W13B', 'W13C', 'W15', 'W16'))
    expanded(is('W13A', 'W16') ? 'plate' : id === 'W13C' ? 'blank' : 'rod')
  if (direct) {
    p = [0.5, 2, 0]
    section = 25.5
    liftRE = liftCE = -0.18
    junction = 'Ideal 0.4 × 0.4 floor junction'
    let h = [0.3, 0.7, 1.8, 2.2]
    for (let t of parts.filter((t) => t.name.startsWith('Base •'))) t.holes.push(h)
    z('re', 'Boundary-only RE aperture', -3, 0, h, [], -0.18)
  }
  if (id === 'W14') {
    contacts = [
      [6.3, 6.7, -2, 6, 0, 0],
      [19.3, 19.7, -2, 6, 0, 0],
      [9, 17, -3.98, -3.88, 0, 0],
      [9, 17, 7.88, 7.98, 0, 0],
    ]
    for (let c of contacts) {
      let h = c.slice(0, 4)
      parts.find((q) => q.name === 'Base • deck').holes.push(h)
      z('ce', 'Perimeter sector', -1, 0, h, [], -0.18)
    }
    dist = 0.88
    section = 19.5
    area = 8
    wet = 'Four tied floor sectors · dry routing pending'
    liftCE = -0.18
  }
  if (id === 'W19') {
    let h = [8, 18, -3, 7]
    parts.find((q) => q.g === 'glass').holes.push(h)
    const film = z('ce', 'Transparent CE coating', 1, 1.02, h, [], 0.51)
    film.film = true
    z('glass', 'Coated pane', 1.02, 1.7, h, [], 0.51)
    patch(8, 18, 10, 1, '20 µm illustrative conductive layer · dry edge bus pending')
    liftCE = 0.51
  }
  if (id === 'W16') {
    parts = parts.filter(
      (t) => !['Reference barrel', 'Reference shoulder', 'Reference neck', 'RE terminal'].includes(t.name),
    )
    y('re', 'Filled reservoir', -22, -14, [0.5, X, 2.2])
    y('ports', 'Insulating reservoir shell', -22, -14, [0.5, X, 2.7], [[0.5, X, 2.2]])
    y('seals', 'Reservoir seal', -22.5, -22, [0.5, X, 2.7], [[0.5, X, 0.4]])
    y('pins', 'RE feedthrough', -24, -22, [0.5, X, 0.4])
    junction = 'Local side junction via filled bridge · reservoir isolated from main flow'
  }
  if (id === 'W17') {
    inlet = null
    extension = null
    p = [-45, 2, -2]
    x('ports', 'Supply line', -40, 0, [2, 0.5, 2.5], [[0, 4, 0, 1]])
    x('fluid', 'Indicative feed', -40, 0, [0, 4, 0, 1])
    x('ports', 'Pump symbol', -26, -16, [2, 0.5, 6], [[2, 0.5, 2.5]])
    z('ports', 'Tank wall', -6, 6, [-52, -40, -4, 8], [[-51, -41, -3, 7]])
    z('re', 'Remote reference', -2, 12, [-45, 2, 1])
    z('ports', 'Tank base', -7, -6, [-52, -40, -4, 8])
    status = 'System schematic · path unverified'
    junction = 'Tank symbol · no resistance inference'
  }
  if (is('W20', 'W17')) liftCE = -0.18
  if (is('W16', 'W17', 'W20', 'W14', 'W19'))
    service = 'Provide lateral reference access and a dry rear service zone.'
  else if (!direct)
    service =
      'Reserve axial hose access and vertical insert withdrawal. Check joint retention and gasket squeeze.'
  if (id === 'W10B' || id === 'W10C')
    service = 'Withdraw RE below. Check lead clearance, back-seal compression and hose access.'
  if (id !== 'W17' && (!controls(s).every(([key]) => s[key] === defaults(i)[key]) || cur))
    status = 'Concept · variant unchecked'
  let ref =
    inlet === null
      ? null
      : Math.hypot(Math.max(0, 8 - p[0], p[0] - 18), Math.max(0, -3 - p[1], p[1] - 7), p[2])
  return {
    core,
    parts,
    contacts,
    section,
    p,
    anchor,
    dist,
    ref,
    area,
    ratio: area ? 100 / area : null,
    wet,
    inlet,
    outlet,
    extension,
    volume: extension === null ? null : 269 + extension,
    secondary,
    form,
    status,
    junction,
    service,
    envelope: extent(parts),
    liftCE,
    liftRE,
  }
}
export function facts(s) {
  return build(s)
}
export function assembly(s, cur = false) {
  return build(s, cur).parts
}
