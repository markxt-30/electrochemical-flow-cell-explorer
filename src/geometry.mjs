// All lengths in mm. Rectangles [u0,u1,v0,v1,r?], circles [u,v,r].
// Extrusion planes use right-handed frames: z=(x,y), x=(y,z), y=(z,x).
export const models = [
  [
    'W01',
    'Downstream band',
    'floor',
    1,
    19.6,
    1,
    10,
    'One return after the sample. Check outlet-edge concentration and room for the rear seal.',
  ],
  [
    'W02',
    'Upstream band',
    'floor',
    1,
    6.4,
    1,
    10,
    'Mirror of W01. Reversal tests the electrical model. Upstream products may pass over the sample.',
  ],
  [
    'W03',
    'Single sidewall',
    'wall',
    1,
    13,
    12.5,
    0.8,
    'One flush return on the upper y wall. Check transverse bias against the paired rails.',
  ],
  [
    'W04',
    'Twin sidewalls',
    'wall',
    2,
    13,
    6.25,
    0.8,
    'Opposed rails share a potential. Check the two lateral edges and the weakly served ends.',
  ],
  [
    'W05',
    'Paired floor bands',
    'floor',
    2,
    19.6,
    0.5,
    10,
    'Two linked returns flank the sample. Inspect both x edges and compare with W04 and W06.',
  ],
  [
    'W06',
    'Paired roof bands',
    'roof',
    2,
    19.6,
    0.5,
    10,
    'Two returns in the window outside the WE projection. Check objective cone and window sealing.',
  ],
  [
    'W07',
    'Port insert',
    'port',
    1,
    25.5,
    0.75,
    3.2,
    'The short straight limits wet area. Switch ends for a mirror check. Inspect the port seam.',
  ],
  [
    'W08',
    'Straight extension',
    'module',
    1,
    30,
    5,
    3.2,
    'A separate 8 mm extension adds 32 mm³. Include its filled passage in both follow-up models.',
  ],
].map(([id, name, type, n, x, w, h, note]) => ({ id, name, type, n, x, w, h, note }))
export const groups = {
  we: [
    'Working electrode',
    '#a0a9b4',
    '10 × 10 mm metal at z = 0. A stepped coupon seats from below. Verify flushness, edge masking and crevice attack.',
  ],
  ce: [
    'Counter electrode',
    '#7653b9',
    'Solid purple inserts. Only faces touching blue electrolyte count. Paired pieces need a common external CE terminal.',
  ],
  re: [
    'Reference junction',
    '#008f85',
    'Teal marks the reference assembly. The sensing point is at the liquid junction. No prescribed current.',
  ],
  fluid: [
    'Electrolyte',
    '#4199e8',
    'Blue is the computational liquid. The parent stops at x = 0 and 26. External modules add the passages shown in blue.',
  ],
  optics: [
    'Optical envelope',
    '#eca340',
    '10 × 10 mm vertical projection up to z = 9. A clearance guide only. Check actual NA, barrel, refraction and working distance.',
  ],
  frame: [
    'Housing & spacer',
    '#a6b4c3',
    'Insulating base, two rigid spacer lands and a clamping frame. The ideal compressed stack sets the fluid gap.',
  ],
  glass: [
    'Optical window',
    '#9ccddd',
    'Concept pane from z = 1 to 1.7. W06 needs sealed metal inserts or a patterned recessed surround.',
  ],
  seals: [
    'Seals',
    '#394452',
    'Two 0.10 mm compressed sheet lands plus the 0.20 mm rear shoulder seal. Gland, squeeze and material remain open.',
  ],
  holder: [
    'Sample holder',
    '#60758a',
    'Rear platen and four retention pins seat the coupon. Set height by stops and selective shims. Threads and compliance omitted.',
  ],
  bolts: [
    'Clamp hardware',
    '#8293a3',
    'Four simplified clamp fasteners. Verify preload, clearances and safe glass support before fabrication.',
  ],
  pins: [
    'Contacts & leads',
    '#c08842',
    'Dry contact pins and lead stubs. Connect the paired CE pins externally. Protect and strain-relieve all contacts.',
  ],
  ports: [
    'Port adapters',
    '#708297',
    'Insulated external passages and retention envelopes. Tube interfaces, threads and preload require detailing.',
  ],
}
export function defaults(i) {
  let m = models[i]
  return { i, x: m.x, w: m.w, rx: i === 6 ? 0.5 : 6.5, mirror: false }
}
export function limits(s) {
  let { type: t, n } = models[s.i]
  if (t === 'wall')
    return n === 1
      ? [
          [12.5, 13.5, 0.1],
          [5, 13, 0.25],
        ]
      : [
          [12.5, 13.5, 0.1],
          [4, 8, 0.25],
        ]
  if (t === 'port')
    return [
      [25.45, 25.55, 0.05],
      [0.4, 0.8, 0.05],
    ]
  if (t === 'module')
    return [
      [29.5, 30.5, 0.1],
      [2, 6, 0.25],
    ]
  return [n === 1 && s.i === 1 ? [6, 6.5, 0.1] : [19.5, 20, 0.1], [0.4, 1.2, 0.1]]
}
export function outline(curve = false) {
  const l = [
      [0, 0],
      [1, 0],
    ],
    N = curve ? 48 : 1
  for (let i = 1; i <= N; i++) {
    let t = i / N
    l.push([1 + 4 * t, -4.125 * (curve ? t * t * (3 - 2 * t) : t)])
  }
  let lo = l.concat(
    l
      .slice()
      .reverse()
      .map(([x, y]) => [26 - x, y]),
  )
  return lo
}
export function profile(low) {
  return low.concat(
    low
      .slice()
      .reverse()
      .map(([x, y]) => [x, 4 - y]),
  )
}
export function facts(s) {
  const { type: t, n, h } = models[s.i],
    w = s.w,
    x = s.mirror ? 26 - s.x : s.x
  const contacts = Array.from({ length: n }, (_, j) => {
    let cx = j && t !== 'wall' ? 26 - x : x,
      cy = t === 'wall' ? (j ? -4.125 : 8.125) : 2,
      cz = t === 'roof' ? 1 : t === 'wall' ? 0.5 : 0
    return [
      cx - w / 2,
      cx + w / 2,
      cy - (t === 'wall' ? 0 : h / 2),
      cy + (t === 'wall' ? 0 : h / 2),
      cz - (t === 'wall' ? h / 2 : 0),
      cz + (t === 'wall' ? h / 2 : 0),
    ]
  })
  const gap = (a, b, c, d, e, f) => Math.hypot(Math.max(a - 18, 8 - b, 0), Math.max(c - 7, -3 - d, 0), e)
  let p = [s.rx, t === 'port' ? 0 : -4.125, 0.5]
  return {
    contacts,
    p,
    area: w * h * n,
    dist: Math.min(...contacts.map((c) => gap(...c))),
    ref: gap(p[0], p[0], p[1], p[1], 0.5, 0.5),
    volume: t === 'module' ? 301 : 269,
  }
}
export function assembly(s, cur = false) {
  const parts = [],
    low = s.cass?.low ?? outline(cur),
    f = facts(s),
    m = models[s.i]
  function add(g, name, axis, a, b, shape, holes = [], lift = 0) {
    parts.push({ g, name, axis, a, b, shape, holes, lift })
  }
  const z = (...a) => add(a[0], a[1], 'z', ...a.slice(2))
  const y = (...a) => add(a[0], a[1], 'y', ...a.slice(2))
  const x = (...a) => add(a[0], a[1], 'x', ...a.slice(2))
  const x0 = low[0][0],
    x1 = low.at(-1)[0],
    custom = !!s.cass
  const body = m.type === 'port' ? [0, 26, -14, 18] : [0, 26, -14, 18, 1.8],
    studs = [3, 23].flatMap((a) => [-11, 15].map((b) => [a, b, 1]))
  if (custom) {
    body[0] = x0
    body[1] = x1
    for (let t of studs) {
      t[0] = t[0] === 3 ? x0 + 3 : x1 - 3
    }
  }
  const retain = [9, 17].flatMap((a) => [-5.8, 9.8].map((b) => [a, b, 0.65]))
  const hole = [8, 18, -3, 7],
    seat = [7.2, 18.8, -3.8, 7.8]
  let floor = [],
    roof = [],
    slots = [[], []]
  if (s.tapFace) {
    let u = s.tapFace === 'roof',
      a = s.rx,
      h = [a, 2, 0.21]
    ;(u ? roof : floor).push(h)
    z('re', 'Sensing disk', u ? 1 : -3, u ? 1.7 : 0, h, [], u ? 0.51 : -0.18)
    z('re', 'External reference', u ? 1.7 : -9, u ? 7.7 : -3, [a, 2, 1], [], u ? 0.51 : -0.18)
    z('seals', 'RE ferrule', u ? 1.7 : -3.5, u ? 2.2 : -3, [a, 2, 1.28], [[a, 2, 1]], u ? 0.51 : -0.18)
    z('pins', 'RE terminal', u ? 7.7 : -10, u ? 8.7 : -9, [a, 2, 0.32], [], u ? 0.51 : -0.18)
  }
  z('fluid', 'W4 parent', 0, 1, profile(low))
  z('optics', 'Vertical WE projection', 1, 9, hole)
  z('we', 'Exposed coupon', -2.2, 0, hole, [], -0.56)
  z('we', 'Dry shoulder', -3, -2.2, seat, [], -0.56)
  z('seals', 'Coupon seal', -2.2, -2, seat, [hole], -0.4)
  z('holder', 'Clamp plate', -4.8, -3, [7.2, 18.8, -7.3, 11.3, 1], [[13, 2, 0.85], ...retain], -0.88)
  for (let [a, b] of retain) {
    z('holder', 'Platen screw', -5.45, -4.8, [a, b, 1], [], -1.12)
    z('holder', 'Platen pin', -4.8, -1, [a, b, 0.59], [], -1.12)
  }
  z('pins', 'WE rear terminal', -7, -3, [13, 2, 0.77], [], -1.07)
  if (!s.skipCE)
    for (let [i, [l, r, b, t, u, v]] of f.contacts.entries()) {
      let a = (l + r) / 2,
        rect = [l, r, b, t]
      if (m.type === 'wall') {
        let sign = i ? -1 : 1,
          far = i ? -14 : 18
        slots[i ? 0 : 1].push([l, r])
        y('ce', 'Wall rail ' + (i + 1), Math.min(b, far), Math.max(b, far), [u, v, l, r])
        y('pins', 'CE side terminal', Math.min(far, far + sign * 2.4), Math.max(far, far + sign * 2.4), [
          0.5,
          a,
          0.32,
        ])
      } else if (m.type === 'roof') {
        roof.push(rect)
        z('ce', 'Roof insert ' + (i + 1), 1, 1.7, rect, [], 0.51)
        z('pins', 'CE upper terminal', 1.7, 3.7, [a, 2, 0.16], [], 0.51)
      } else {
        if (m.type !== 'module') floor.push(rect)
        z('ce', m.type === 'module' ? 'Cartridge plate' : 'Floor insert ' + (i + 1), -3, 0, rect, [], -0.18)
        z('pins', 'CE lower terminal', -5.5, -3, [a, 2, Math.min(0.58, s.w * 0.39)], [], -0.18)
      }
    }
  z('frame', 'Base • lower', -3, -2, body, [seat, ...floor, ...studs, ...retain], -0.18)
  z('frame', 'Base • upper', -2, -1, body, [hole, ...floor, ...studs, ...retain], -0.18)
  z('frame', 'Base • deck', -1, 0, body, [hole, ...floor, ...studs], -0.18)
  let [a, b] = f.p
  if (!s.skipRE && !s.tapFace) {
    slots[0].push([a - 0.2, a + 0.2])
    y('re', 'Liquid junction', b - 0.35, b, [0.3, 0.7, a - 0.2, a + 0.2])
    y('re', 'Bridge', -14, b - 0.35, [0.3, 0.7, a - 0.2, a + 0.2])
    for (let [d, e] of [
      [0.1, 0.3],
      [0.7, 0.9],
    ])
      y('frame', 'Junction seat', -14, b, [d, e, a - 0.2, a + 0.2])
    y('re', 'Reference barrel', -21, -16, [0.5, a, 1.45])
    y('re', 'Reference shoulder', -16, -14.6, [0.5, a, 1.85])

    y('re', 'Reference neck', -14.6, -14, [0.5, a, 1.45])
    y('pins', 'RE terminal', -23, -21, [0.5, a, 0.48])
  }
  for (let j of [0, 1]) {
    let wall = low.map(([x, y]) => [x, j ? 4 - y : y]),
      end = j ? 18 : -14
    function land(L, R) {
      let arr = wall.filter(([x]) => x > L && x < R)
      function at(x) {
        let i = wall.findIndex(([a]) => a >= x)
        if (!i) return wall[0]
        let [p, q] = wall[i - 1],
          [r, t] = wall[i]
        return [x, q + ((t - q) * (x - p)) / (r - p)]
      }
      let pts = [at(L), ...arr, at(R), [R, end]]
      if (R === x1 && m.type !== 'port') {
        pts.pop()
        for (let i = 0; i <= 10; i++) {
          let t = (i * Math.PI) / 20
          pts.push([x1 - 1.8 + 1.8 * Math.cos(t), end + (j ? -1 : 1) * 1.8 * (1 - Math.sin(t))])
        }
      }
      if (L === x0 && m.type !== 'port') {
        for (let i = 10; i >= 0; i--) {
          let t = (i * Math.PI) / 20
          pts.push([x0 + 1.8 - 1.8 * Math.cos(t), end + (j ? -1 : 1) * 1.8 * (1 - Math.sin(t))])
        }
      } else pts.push([L, end])
      return pts
    }
    let holes = (l, r) => studs.filter(([x, y]) => x > l && x < r && (j ? y > 0 : y < 0))
    z('seals', 'Bottom sheet', 0, 0.1, land(x0, x1), holes(x0, x1), -0.07)
    z('seals', 'Top sheet', 0.9, 1, land(x0, x1), holes(x0, x1), 0.24)
    let last = x0
    for (let [l, r] of [...slots[j].sort((a, b) => a[0] - b[0]), [x1, x1]]) {
      if (l > last) z('frame', 'Spacer land', 0.1, 0.9, land(last, l), holes(last, l))
      last = r
    }
  }
  z('glass', 'Window', 1, 1.7, body, [...studs, ...roof], 0.51)
  z(
    'frame',
    'Bezel',
    1.7,
    3.3,
    body,
    [custom ? [x0 + 2, x1 - 2, -7, 11, 1.25] : [2, 24, -7, 11, 1.25], ...studs],
    0.81,
  )
  for (let [a, b] of studs) {
    z('bolts', 'Through stud', -4.15, 3.3, [a, b, 0.88], [], 1.16)
    z('bolts', 'Socket head', 3.3, 4.26, [a, b, 1.63], [[a, b, 0.68]], 1.16)
    z('bolts', 'Lower nut', -4.15, -3, [a, b, 1.55], [[a, b, 0.89]], -0.18)
  }
  const extra = m.type === 'module'
  if (extra) {
    z('fluid', 'Outlet extension', 0, 1, [26, 34, 0, 4])
    z('frame', 'Cartridge floor', -3, 0, [26, 34, -2, 6], [f.contacts[0].slice(0, 4)], -0.18)
    z('frame', 'Cartridge cover', 1, 3, [26, 34, -2, 6], [], 0.51)
    for (let [a, b] of [
      [-2, 0],
      [4, 6],
    ])
      z('frame', 'Cartridge cheek', 0, 1, [26, 34, a, b])
  }
  if (!s.skipPorts)
    for (let side of [-1, 1]) {
      let end = side < 0 ? 0 : extra ? 34 : 26
      for (let [u, v, r] of [
        [0, 1, 2.86],
        [1, 4, 3.38],
        [4, 6, 2.69],
        [6, 6.7, 2.96],
        [6.7, 9, 2.69],
      ]) {
        let A = end + side * u,
          B = end + side * v
        let shape =
          u === 1
            ? Array.from({ length: 6 }, (_, i) => [
                2 + r * Math.cos((i * Math.PI) / 3),
                0.5 + r * Math.sin((i * Math.PI) / 3),
              ])
            : [2, 0.5, r]
        x('ports', (side === 1 ? 'Outlet' : 'Inlet') + ' union', Math.min(A, B), Math.max(A, B), shape, [
          [0, 4, 0, 1],
        ])
      }
    }
  return parts
}
