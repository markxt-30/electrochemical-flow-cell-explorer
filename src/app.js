import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import {
  createIcons,
  Layers3,
  Layers,
  Columns2,
  Download,
  ChevronDown,
  Blend,
  Slice,
  Ruler,
  Tags,
  ScanEye,
  Maximize,
  Box,
  RotateCcw,
  ArrowLeftRight,
} from 'lucide'
import { models, groups, assembly, defaults, facts, limits, controls as fields, build } from './ports.mjs'
createIcons({
  icons: {
    Layers3,
    Layers,
    Columns2,
    Download,
    ChevronDown,
    Blend,
    Slice,
    Ruler,
    Tags,
    ScanEye,
    Maximize,
    Box,
    RotateCcw,
    ArrowLeftRight,
  },
})
const $ = (id) => document.getElementById(id),
  V = (...a) => new T.Vector3(...a),
  fmt = (n) => (n == null ? '—' : Number(n.toFixed(3))),
  on = (id, b) => $(id).classList.toggle('active', b)
import {
  history as evidence,
  source,
  newDesign,
  select,
  inputFields,
  changes,
  chamber,
  title,
  evaluate,
  record,
  customPair,
  validateData,
} from './design.mjs'
import { catalog, startDXF, basis, seed, parentName } from './design.mjs'
import { examples } from './examples.mjs'
import { assets } from './reference-step.mjs'
let reference = true,
  refParent = 'TAP',
  overlayID = -1,
  counter = 0,
  library = [],
  active = 0,
  other = -1,
  state = [],
  views = [],
  mode = 'core',
  view = 'iso',
  ortho = true,
  compare = false,
  ghost = false,
  labels = true,
  dims = false,
  cut = false,
  flip = false,
  selected = 'fluid',
  visible = {},
  queue = false,
  lock = false,
  swap = false
const panes = () => state.slice(0, compare ? 2 : 1),
  mem = {},
  saved = new WeakMap()
const safe = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
function sync() {
  const alt = refParent === 'TAP' ? 'CUR' : 'TAP'
  const docs = reference
    ? [refParent, alt].map((k) => newDesign(k, 'REF', overlayID))
    : [library[active], library[other] || { ...seed(library[active]), uid: 'REF' }]
  state = docs.map((d) => ({ d, i: d.el.i, f: evaluate(d) }))
}
sync()
const plane = new T.Plane()
function path(s) {
  const p = new T.Shape()
  if (Array.isArray(s[0])) {
    s.forEach(([a, b], i) => (i ? p.lineTo(a, b) : p.moveTo(a, b)))
    p.closePath()
  } else if (s.length === 3) p.absarc(...s, 0, 2 * Math.PI)
  else {
    let [l, r, b, t, k = 0] = s
    p.moveTo(l + k, b)
    p.lineTo(r - k, b)
    if (k) p.absarc(r - k, b + k, k, -Math.PI / 2, 0)
    p.lineTo(r, t - k)
    if (k) p.absarc(r - k, t - k, k, 0, Math.PI / 2)
    p.lineTo(l + k, t)
    if (k) p.absarc(l + k, t - k, k, Math.PI / 2, Math.PI)
    p.lineTo(l, b + k)
    if (k) p.absarc(l + k, b + k, k, Math.PI, Math.PI * 1.5)
    p.closePath()
  }
  return p
}
function loftGeometry(p) {
  const pos = [],
    liquid = p.g === 'fluid',
    sta = p.stations
  const [u, v, y, z] = p.shape,
    outer = [
      [u, y],
      [v, y],
      [v, z],
      [u, z],
    ]
  const pt = (x, a) => [x, ...a]
  function walls(l, r, A, B, inv) {
    for (let i = 0; i < A.length; i++) {
      let j = (i + 1) % A.length
      let a = pt(l, A[i]),
        b = pt(l, A[j]),
        c = pt(r, B[j]),
        d = pt(r, B[i])
      for (let t of inv ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) pos.push(...t)
    }
  }
  for (let i = 1; i < sta.length; i++) walls(sta[i - 1].a, sta[i].a, sta[i - 1].loop, sta[i].loop, !liquid)
  if (!liquid) walls(p.a, p.b, outer, outer, false)
  for (let row of [sta[0], sta.at(-1)]) {
    let contour = liquid ? row.loop : outer,
      holes = liquid ? [] : [row.loop],
      verts = contour.concat(...holes)
    const vec = (a) => a.map(([u, v]) => new T.Vector2(u, v))
    for (let tri of T.ShapeUtils.triangulateShape(vec(contour), holes.map(vec))) {
      if (row.a === p.a) tri.reverse()
      for (let k of tri) pos.push(row.a, ...verts[k])
    }
  }
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.computeVertexNormals()
  return geo
}
function shape(p) {
  if (p.stations) return loftGeometry(p)
  let poly = path(p.shape)
  poly.holes = p.holes.map(path)
  let g = new T.ExtrudeGeometry(poly, { depth: p.b - p.a, bevelEnabled: false, curveSegments: 28 })
  g.translate(0, 0, p.a)
  if (p.axis !== 'z')
    g.applyQuaternion(
      new T.Quaternion().setFromAxisAngle(
        V(1, 1, 1).normalize(),
        ((p.axis === 'x' ? 1 : -1) * Math.PI * 2) / 3,
      ),
    )
  return g
}
const colors = {
  we: 0xb1b8c0,
  ce: 0x8653c9,
  re: 0x009c8c,
  frame: 0xe1e7ec,
  glass: 0xa6dbef,
  pins: 0xd79a45,
  ports: 0x8899aa,
  holder: 0x657d91,
  bolts: 0x94a4af,
  seals: 0x303c47,
}
const edgeColors = { we: 0x455365, ce: 0x432171, re: 0x005a52, fluid: 0x2979bf, optics: 0xcc8229 }
function fillScene(v) {
  let { obj, scene } = v
  obj.traverse((o) => {
    o.geometry?.dispose()
    o.material?.dispose()
  })
  obj.clear()
  const parts = state[v.i].f.parts,
    exp = mode === 'exp' ? 11 : 0
  for (let p of parts) {
    const g = p.g
    if (!visible[g] || (mode === 'core' && p.name === 'Dry shoulder')) continue
    let transparent = ghost && ['frame', 'holder', 'seals', 'bolts', 'ports'].includes(g)
    let opacity = p.film
      ? 0.36
      : g === 'other'
        ? 0.52
        : transparent
          ? 0.13
          : g === 'glass'
            ? 0.18
            : g === 'fluid'
              ? 0.29
              : g === 'optics'
                ? 0.09
                : 1
    let material = new T.MeshStandardMaterial({
      color: swap && p.swap && g !== 'fluid' ? 0x40b7a6 : (colors[g] ?? groups[g][1]),
      metalness: g === 'we' ? 0.43 : g === 'bolts' || g === 'pins' ? 0.38 : 0.08,
      roughness: g === 'we' ? 0.32 : 0.52,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity === 1,
      side: opacity === 1 ? T.DoubleSide : T.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    })
    let geo = shape(p)
    if (g === 'we') {
      const pos = geo.getAttribute('position'),
        tint = []
      for (let i = 0; i < pos.count; i++) {
        let l = 0.8 + 0.24 * Math.cos((pos.getX(i) - 0.41 * pos.getY(i) - 12) * 0.69)
        tint.push(l, l, l)
      }
      geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
      material.vertexColors = true
      material.color.setHex(0xcfd2d4)
    }
    let mesh = new T.Mesh(geo, material)
    mesh.position.z = p.lift * exp
    mesh.userData = { ...p }
    mesh.name = p.name
    mesh.renderOrder = g === 'fluid' ? 4 : g === 'glass' ? 5 : transparent ? 2 : g === 'optics' ? 6 : 0
    mesh.castShadow = opacity === 1
    mesh.receiveShadow = opacity === 1
    let edges = new T.LineSegments(
      new T.EdgesGeometry(geo, 26),
      new T.LineBasicMaterial({
        color: edgeColors[g] ?? 0x4e6173,
        transparent: true,
        depthWrite: false,
        opacity: transparent
          ? 0.16
          : g === 'glass'
            ? 0.28
            : g === 'frame'
              ? 0.32
              : g === 'fluid'
                ? 0.73
                : 0.52,
      }),
    )
    edges.renderOrder = 7
    mesh.add(edges)
    obj.add(mesh)
  }
  v.shadow.position.z = mode === 'exp' ? -21 : Math.min(-7.1, state[v.i].f.envelope.lo[2] - 0.1)
  v.shadow.visible = !cut
  draw()
}
function makeView(i) {
  const node = document.createElement('div')
  node.className = 'pane'
  $('panes').append(node)
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', 'overlay')
  node.append(renderer.domElement, svg)
  const scene = new T.Scene(),
    obj = new T.Group()
  scene.add(obj, new T.HemisphereLight(0xffffff, 0xbecde0, 1.8))
  let key = new T.DirectionalLight(0xfffaff, 2.05)
  key.position.set(-12, -22, 48)
  key.target.position.set(13, 2, 0)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -39, right: 39, top: 39, bottom: -39, near: 1, far: 115 })
  key.shadow.mapSize.set(1536, 1536)
  key.shadow.normalBias = 0.018
  key.shadow.bias = -0.0004
  scene.add(key, key.target)
  let rim = new T.DirectionalLight(0xd7e8ff, 1.05)
  rim.position.set(2, 6, 4)
  scene.add(rim)
  let shadow = new T.Mesh(
    new T.PlaneGeometry(160, 160),
    new T.ShadowMaterial({ color: 0x1a3856, opacity: 0.054, depthWrite: false }),
  )
  shadow.position.x = 13
  shadow.receiveShadow = true
  scene.add(shadow)
  let v = { i, node, renderer, scene, obj, svg, shadow }
  views.push(v)
  let start
  node.onpointerdown = (e) => {
    start = [e.clientX, e.clientY]
  }
  node.onpointerup = (e) => {
    if (!start || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 4 || e.button !== 0) return
    let rect = node.getBoundingClientRect(),
      ray = new T.Raycaster()
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - rect.left)) / rect.width - 1,
        y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
      },
      v.cam,
    )
    let hits = ray
      .intersectObjects(obj.children, false)
      .filter((h) => !cut || plane.distanceToPoint(h.point) >= 0)
    let hit = hits.find((h) => h.object.material.opacity === 1) ?? hits[0]
    if (hit) inspect(hit.object.userData.g, hit.object.name, i)
  }
  camera(v)
  fillScene(v)
  return v
}
function camera(v) {
  v.ctrl?.dispose()
  let cam = (v.cam = ortho
    ? new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 800)
    : new T.PerspectiveCamera(31, 1, 0.05, 800))
  cam.up.set(0, 0, 1)
  cam.position.set(48, -41, 43)
  let ctrl = (v.ctrl = new OrbitControls(cam, v.node))
  ctrl.minDistance = 4
  ctrl.maxDistance = 420
  ctrl.minZoom = 0.15
  ctrl.maxZoom = 30
  ctrl.screenSpacePanning = true
  ctrl.addEventListener('change', () => {
    if (lock) return
    lock = true
    for (let w of views)
      if (w !== v && w.cam) {
        w.cam.position.copy(cam.position)
        w.cam.zoom = cam.zoom
        w.ctrl.target.copy(ctrl.target)
        w.ctrl.update()
        w.cam.updateProjectionMatrix()
      }
    lock = false
    draw()
  })
  ctrl.addEventListener('start', () =>
    document.querySelectorAll('[data-view]').forEach((b) => b.classList.remove('active')),
  )
}
function fit(preset = view) {
  view = preset
  lock = true
  for (let v of views) {
    let w = v.node.clientWidth,
      h = v.node.clientHeight,
      ar = w / h
    let extra = state.slice(0, views.length).some((s) => s.i === 7),
      exp = mode === 'exp'
    let main = mode === 'core' && !visible.frame && !visible.ports,
      bare = main && panes().every((o) => o.i < 0)
    let span = Math.max(
      (main ? 36 : exp ? 57 : 48) + (extra ? 6 : 0),
      ((main ? 42 : 61) + (extra ? 9 : 0)) / ar,
    )
    if (view === 'top') span = Math.max(main ? 43 : 53, ((main ? 36 : 54) + (extra ? 8 : 0)) / ar)
    if (['side', 'front'].includes(view))
      span = Math.max(exp ? 49 : main ? 20 : 24, ((main ? 38 : 56) + (extra ? 8 : 0)) / ar)
    if (bare) span = Math.max(view === 'side' ? 14 : 22, (view === 'front' ? 19 : 35) / ar)
    let cam = v.cam
    v.renderer.setSize(w, h, false)
    if (ortho)
      Object.assign(cam, {
        left: (-span * ar) / 2,
        right: (span * ar) / 2,
        top: span / 2,
        bottom: -span / 2,
      })
    else cam.aspect = ar
    cam.zoom = 1
    let dir = { iso: V(0.78, -1.22, 1.14), top: V(0, -0.00001, 1), side: V(0, -1, 0), front: V(1, 0, 0) }[
      view
    ].normalize()
    let center = V(extra ? 16 : 13, main ? -1.8 : 0, exp ? -1 : -0.9)
    if (preset === 'iso' && main) center.x -= 1.5
    if (view === 'top') center.y = -2
    if (bare) center = V(13, 2, -0.5)
    if (!bare || panes().some((s) => s.f.extension)) {
      const env = views.map((u) => state[u.i].f.envelope)
      center.x = (Math.min(...env.map((e) => e.lo[0])) + Math.max(...env.map((e) => e.hi[0]))) / 2
      center.z = exp ? 0 : 1
      center.y = (Math.min(...env.map((e) => e.lo[1])) + Math.max(...env.map((e) => e.hi[1]))) / 2
    }
    v.ctrl.target.copy(center)
    cam.position.copy(center).addScaledVector(dir, ortho ? 86 : span / (2 * Math.tan((31 * Math.PI) / 360)))
    v.ctrl.update()
    cam.updateProjectionMatrix()
    // Fit both views to the same field, including remote probes and the extreme exploded layers.
    let factor = 1
    const right = V(1, 0, 0).applyQuaternion(cam.quaternion),
      up = V(0, 1, 0).applyQuaternion(cam.quaternion)
    for (let other of views)
      for (let mesh of other.obj.children) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
        const { min, max } = mesh.geometry.boundingBox
        for (let x of [min.x, max.x])
          for (let y of [min.y, max.y])
            for (let z of [min.z, max.z]) {
              let delta = V(x, y, z).add(mesh.position).sub(center)
              let u = delta.dot(right),
                r = delta.dot(up),
                depth = ortho ? 0 : delta.dot(dir) * 0.555
              let safeX = ar * Math.max(0.52, 1 - (2 * (u < 0 ? Math.min(75, w * 0.17) : 24)) / w)
              let safeY = Math.max(0.5, 1 - (2 * (compare ? 96 : 80)) / h)
              factor = Math.max(
                factor,
                ((2 * Math.abs(u)) / safeX + depth) / span,
                ((2 * Math.abs(r)) / safeY + depth) / span,
              )
            }
      }
    if (ortho) cam.zoom = 1 / factor
    else
      cam.position.copy(center).addScaledVector(dir, (factor * span) / (2 * Math.tan((31 * Math.PI) / 360)))
    cam.updateProjectionMatrix()
  }
  lock = false
  document
    .querySelectorAll('[data-view]')
    .forEach((b) => b.classList.toggle('active', b.dataset.view === view))
  draw()
}
function overlay(v) {
  let w = v.node.clientWidth,
    h = v.node.clientHeight,
    cam = v.cam,
    s = state[v.i],
    m = models[s.i] || {},
    f = s.f
  let out = '',
    font = 'Segoe UI,Arial,sans-serif'
  const xy = (p) => {
    let q = p.clone().project(cam)
    return [((q.x + 1) * w) / 2, ((1 - q.y) * h) / 2]
  }
  const line = (x, y, a, b, c = '#48667b', stroke = 1) =>
    (out +=
      '<path d="M' +
      x +
      ' ' +
      y +
      ' L' +
      a +
      ' ' +
      b +
      '" fill="none" stroke="' +
      c +
      '" stroke-width="' +
      stroke +
      '"/>')
  const txt = (x, y, t, c = '#284759', size = 12, weight = 600) =>
    (out +=
      '<text x="' +
      x +
      '" y="' +
      y +
      '" font-family="' +
      font +
      '" font-size="' +
      size +
      '" font-weight="' +
      weight +
      '" text-anchor="middle" fill="' +
      c +
      '">' +
      t +
      '</text>')
  function tag(x, y, t, c = '#24445a') {
    let width = String(t).length * 6.95 + 22
    out +=
      '<rect x="' +
      (x - width / 2) +
      '" y="' +
      (y - 12) +
      '" width="' +
      width +
      '" height="24" rx="6" fill="white" fill-opacity=".96" stroke="#d2dfe6"/>'
    txt(x, y + 4, t, c)
  }
  function call(p, dx, dy, t, c) {
    if (cut && plane.distanceToPoint(p) < 0) return
    let [x, y] = xy(p),
      end = Math.min(w - 40, Math.max(46, x + dx)),
      ey = Math.min(h - 82, Math.max(90, y + dy))
    if (x < 0 || x > w || y < 0 || y > h) return
    line(x, y, end, ey, c, 1.2)
    out +=
      '<circle cx="' + x + '" cy="' + y + '" r="3.8" stroke="white" stroke-width="1.4" fill="' + c + '"/>'
    tag(end, ey, t, c)
  }
  let exp = mode === 'exp' ? 11 : 0
  if (compare)
    tag(
      w / 2,
      h < 380 ? (v.i ? 22 : 68) : 83,
      (v.i ? 'B  ' : 'A  ') + (s.d.uid === 'REF' ? parentName(s.d) : safe(s.d.uid)) + ' · ' + title(s.d),
    )
  if (!f.ok) {
    tag(w / 2, h / 2, 'Review geometry settings', '#983b21')
    v.svg.innerHTML = out
    return
  }
  if (labels && !dims && w > 255 && !cut) {
    let k = w < 440 ? 0.63 : 1
    if (visible.we) call(V(13, 3, -0.56 * exp), -16 * k, -113 * k, 'WE', '#324757')
    if (visible.ce && f.area) {
      let [a, b, c, d, e, g] = f.contacts[0]
      let A = f.anchor || [(a + b) / 2, (c + d) / 2, (e + g) / 2]
      call(
        V(
          A[0],
          A[1],
          A[2] + exp * (f.liftCE ?? (m.type === 'roof' ? 0.51 : m.type === 'wall' ? 0 : -0.18)),
        ),
        54 * k,
        -64 * k,
        'CE',
        '#6734a0',
      )
    }
    if (visible.re && f.p)
      call(V(f.p[0], f.p[1], f.p[2] + (f.liftRE || 0) * exp), -54 * k, -45 * k, 'RE', '#007b71')
    if (m.id === 'W17' && visible.ports) call(V(-21, 2, 6), 12, 46, 'Pump', '#345066')
    if (exp && w > 520) {
      if (visible.glass) call(V(21, 14, f.gap + 0.7 + 0.51 * exp), -42, -46, 'Window')
      if (visible.holder) call(V(15, -6, -4 - 0.88 * exp), 96, 7, 'Platen')
    }
  }
  function dim(p, q, t, off) {
    let [x, y] = xy(p),
      [a, b] = xy(q),
      len = Math.hypot(a - x, b - y)
    if (len < 3) return
    let u = (y - b) / len,
      v = (a - x) / len
    line(x, y, x + u * (off + 4), y + v * (off + 4))
    line(a, b, a + u * (off + 4), b + v * (off + 4))
    x += u * off
    y += v * off
    a += u * off
    b += v * off
    line(x, y, a, b)
    for (let [m, n] of [
      [x, y],
      [a, b],
    ])
      line(m - u * 4, n - v * 4, m + u * 4, n + v * 4)
    tag((x + a) / 2, (y + b) / 2, t)
  }
  if (dims) {
    let a = f.a.end,
      b = f.b.end,
      z = f.gap,
      q = f.c.W / 2
    dim(V(b, 2 + q, z), V(a, 2 + q, z), fmt(b - a) + ' mm', 38)
    dim(V(b, 2 - q, z), V(b, 2 + q, z), fmt(q * 2), 34)
    dim(V(8, -3, -0.56 * exp), V(18, -3, -0.56 * exp), '10', 26)
    dim(V(a, 2 - f.a.width / 2, 0), V(a, 2 - f.a.width / 2, z), fmt(z) + ' mm', 38)
  }
  let ox = w - 60,
    oy = h - 62
  for (let [k, c, d] of [
    ['X', '#c25b50', V(1, 0, 0)],
    ['Y', '#158477', V(0, 1, 0)],
    ['Z', '#417acf', V(0, 0, 1)],
  ]) {
    d.applyQuaternion(cam.quaternion.clone().invert())
    if (Math.hypot(d.x, d.y) < 0.05) continue
    line(ox, oy, ox + d.x * 29, oy - d.y * 29, c, 2.1)
    txt(ox + d.x * 40, oy - d.y * 40 + 4, k, c, 11)
  }
  v.svg.innerHTML = out
}
function render() {
  for (let v of views) {
    v.renderer.clippingPlanes = cut ? [plane] : []
    for (let m of v.obj.children)
      if (['fluid', 'other'].includes(m.userData.g)) {
        let side = cut ? T.DoubleSide : T.FrontSide
        if (m.material.side !== side) {
          m.material.side = side
          m.material.needsUpdate = true
        }
        m.material.opacity = cut ? 0.74 : m.userData.g === 'fluid' ? 0.29 : 0.52
        if (cut) m.material.emissive.setHex(0x135789)
        else m.material.emissive.setHex(0)
      }
    v.renderer.render(v.scene, v.cam)
    overlay(v)
  }
}
function draw() {
  if (!queue) {
    queue = true
    requestAnimationFrame(() => {
      queue = false
      render()
    })
  }
}
function layers() {
  $('layersMenu').innerHTML =
    '<b>Show components</b><label class="layer">Highlight replaceable parts <input type="checkbox" id="highlight" ' +
    (swap ? 'checked' : '') +
    '></label>' +
    Object.entries(groups)
      .map(
        ([k, [title, col]]) =>
          '<label class="layer"><span class="dot" style="background:' +
          col +
          '"></span><span>' +
          title +
          '</span><input type="checkbox" id="v' +
          k +
          '" ' +
          (visible[k] ? 'checked' : '') +
          '></label>',
      )
      .join('')
  for (let g in groups)
    $('v' + g).onchange = (e) => {
      visible[g] = e.target.checked
      on('eye', visible.optics)
      inspect(g)
      views.forEach(fillScene)
    }
  $('highlight').onchange = (e) => {
    swap = e.target.checked
    views.forEach(fillScene)
  }
  on('eye', visible.optics)
  on('ghost', ghost)
}
function preset(id) {
  mode = id
  ghost = false
  cut = false
  section()
  menu('')
  for (let k of ['core', 'built', 'exp']) on(k, k === id)
  for (let k in groups)
    visible[k] =
      id === 'core' ? ['we', 'ce', 're', 'fluid', 'other', 'barrier'].includes(k) : k !== 'optics'
  layers()
  views.forEach(fillScene)
  fit()
}
for (let id of ['core', 'built', 'exp']) $(id).onclick = () => preset(id)
document.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => fit(b.dataset.view)))
$('fit').onclick = () => fit()
$('proj').onclick = () => {
  ortho = !ortho
  $('proj').textContent = ortho ? 'Ortho' : 'Perspective'
  views.forEach(camera)
  fit()
}
$('compare').onclick = () => {
  compare = !compare
  on('compare', compare)
  $('panes').classList.toggle('dual', compare)
  sync()
  if (compare) makeView(1)
  else {
    let v = views.pop()
    v.ctrl.dispose()
    v.obj.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose()
    })
    v.renderer.dispose()
    v.renderer.forceContextLoss()
    v.node.remove()
  }
  sidebar()
  fit()
}
$('ghost').onclick = () => {
  if (mode === 'core') preset('built')
  ghost = !ghost
  layers()
  views.forEach(fillScene)
}
$('eye').onclick = () => {
  $('voptics').click()
}
$('labels').onclick = () => {
  labels = !labels
  on('labels', labels)
  draw()
}
$('measure').onclick = () => {
  dims = !dims
  on('measure', dims)
  draw()
}
function menu(id) {
  for (let k of ['cut', 'layers', 'export']) $(k + 'Menu').hidden = k !== id || !$(k + 'Menu').hidden
  on('layers', !$('layersMenu').hidden)
}
$('layers').onclick = () => menu('layers')
$('export').onclick = () => menu('export')
function section(reset = false) {
  let a = $('plane').value,
    r = $('offset')
  if (reset) {
    let [l, h, d] = { x: [-65, 75, 13], y: [-26, 22, 2], z: [-32, 34, 0.5] }[a]
    r.min = l
    r.max = h
    r.value = d
    flip = false
  }
  let n = V()
  n[a] = (a === 'y' ? 1 : -1) * (flip ? -1 : 1)
  plane.set(n, -n[a] * Number(r.value))
  $('at').textContent = r.value + ' mm'
  on('cut', cut)
  for (let v of views) v.shadow.visible = !cut
  draw()
}
function inspectPlane(where) {
  if (mode !== 'built') preset('built')
  const f = state[0].f,
    along = where === 'length'
  if (
    cut &&
    $('plane').value === (along ? 'y' : 'x') &&
    Math.abs(+$('offset').value - (along ? 2 : where === 'ref' ? f.p[0] : f.section)) < 0.025
  ) {
    cut = false
    section()
    fit('iso')
    return
  }
  $('plane').value = along ? 'y' : 'x'
  section(true)
  $('offset').value = along ? 2 : where === 'ref' ? f.p[0] : f.section
  cut = true
  section()
  fit(along ? 'side' : 'front')
  if (!along && !compare) {
    const v = views[0],
      cam = v.cam
    v.ctrl.target.set(+$('offset').value, 2, 2)
    cam.position.copy(v.ctrl.target).add(V(ortho ? 75 : 42, 0, 0))
    if (ortho)
      cam.zoom = (cam.top - cam.bottom) / Math.max(23, (20 * v.node.clientHeight) / v.node.clientWidth)
    v.ctrl.update()
    cam.updateProjectionMatrix()
    draw()
  }
}
$('blank').onclick = () => inspectPlane('ce')
$('refsec').onclick = () => inspectPlane('ref')
$('longsec').onclick = () => inspectPlane('length')
$('cut').onclick = () => {
  if (cut && !$('cutMenu').hidden) {
    $('closeCut').click()
    return
  }
  menu('cut')
  cut = true
  section()
}
$('closeCut').onclick = () => {
  menu('')
  cut = false
  section()
}
$('offset').oninput = () => section()
$('flip').onclick = () => {
  flip = !flip
  section()
}
$('plane').onchange = () => section(true)
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.pop,#bar,#export')) menu('')
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    menu('')
    if (cut) $('closeCut').click()
  }
})
function save(blob, ext, stem = fileStem()) {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = stem + '.' + ext
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 8000)
  menu('')
}
$('glb').onclick = async () => {
  let stem = fileStem(),
    group = new T.Group()
  for (let m of views[0].obj.children) group.add(m.clone(false))
  group.scale.setScalar(0.001)
  group.rotation.x = -Math.PI / 2
  let binary = await new GLTFExporter().parseAsync(group, { binary: true })
  save(new Blob([binary], { type: 'model/gltf-binary' }), 'glb', stem)
}
async function png(index = 0) {
  let v = views[index],
    canvas = document.createElement('canvas'),
    w = v.node.clientWidth,
    h = v.node.clientHeight
  canvas.width = 2400
  canvas.height = Math.round((h * 2400) / w)
  let c = canvas.getContext('2d')
  c.fillStyle = '#f7f9fc'
  c.fillRect(0, 0, canvas.width, canvas.height)
  let scale = v.renderer.getPixelRatio()
  v.renderer.setPixelRatio(2400 / w)
  render()
  c.drawImage(v.renderer.domElement, 0, 0, canvas.width, canvas.height)
  v.renderer.setPixelRatio(scale)
  draw()
  let img = new Image()
  img.src =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
        w +
        ' ' +
        h +
        '" width="' +
        canvas.width +
        '" height="' +
        canvas.height +
        '">' +
        v.svg.innerHTML +
        '</svg>',
    )
  await img.decode()
  c.drawImage(img, 0, 0)
  return new Promise((ok) => canvas.toBlob(ok))
}
function fileStem() {
  let { d } = state[0]
  return (
    d.uid +
    '-' +
    parentName(d) +
    '-' +
    title(d) +
    (reference || d.name === parentName(d) ? '' : '-' + d.name)
  ).replace(/[^A-Za-z0-9_.-]+/g, '-')
}
$('png').onclick = async () => {
  let stem = fileStem()
  save(await png(), 'png', stem)
}
$('step').onclick = () => {
  const k = reference ? state[0].d.parent : state[0].f.unedited ? state[0].d.drawing : state[0].f.sample
  save(
    new Blob([Uint8Array.from(atob(assets[k]), (x) => x.charCodeAt(0))], { type: 'application/step' }),
    'step',
    reference
      ? k + '-W4-fluid'
      : state[0].f.unedited
        ? fileStem() + '-native'
        : fileStem() + '-' + k + '-liquid',
  )
}
$('json').onclick = () => {
  let { d } = state[0]
  save(new Blob([JSON.stringify(record(d, reference), null, 2)], { type: 'application/json' }), 'json')
  saved.set(d, JSON.stringify(d))
}
$('loadFile').onchange = async (e) => {
  let file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  try {
    if (file.size > 4e6) throw Error('File exceeds 4 MB.')
    let data = JSON.parse(await file.text())
    if (data.schema !== 'efc-3.0') throw Error('Choose a Revision 3 JSON record.')
    let d = data.params
    validateData(d)
    let result = evaluate(d)
    if (!result.ok) throw Error(result.error)
    addCopy(d, true)
  } catch (err) {
    alert('Could not load variant. ' + err.message)
  }
}
function inspect(g, name = '', i = 0, open = true) {
  selected = g
  let [label, color, desc] = groups[g],
    { f } = state[i]
  $('picked').innerHTML =
    '<span class="dot" style="background:' +
    color +
    '"></span>' +
    (compare ? (i ? 'B · ' : 'A · ') : '') +
    safe(name || label)
  let absent = !f.parts.some((p) => p.g === g)
  let info = {
    glass:
      'Concept window at z = ' +
      fmt(f.gap) +
      ' to ' +
      fmt(f.gap + 0.7) +
      ' mm. Verify optical thickness and fastening.',
    seals:
      'Two compressed sheet lands, each ' +
      fmt(f.sheet) +
      ' mm. Rear shoulder seal 0.20 mm. Glands and squeeze require specification.',
    optics:
      'Vertical 10 × 10 mm projection from the liquid roof to 8 mm above it. Check objective and working distance.',
    fluid:
      'Blue marks the primary liquid. The core runs from x = ' +
      fmt(f.a?.end) +
      ' to ' +
      fmt(f.b?.end) +
      ' mm. Connected volume ' +
      fmt(f.volume) +
      ' mm³.',
    frame:
      'Insulating chassis, ' +
      fmt(f.spacer) +
      ' mm rigid cassette and upper clamp. Qualify all wetted materials.',
    re:
      (f.junction || 'Side aperture') +
      ' · Centre (' +
      (f.p || []).map(fmt).join(', ') +
      ') mm. Passive potential sensor.',
    ce:
      f.wet +
      ' · ' +
      (f.contacts || [])
        .map((c) =>
          [0, 2, 4]
            .map((j) => (c[j] === c[j + 1] ? fmt(c[j]) : fmt(c[j]) + ' to ' + fmt(c[j + 1])))
            .join(' / '),
        )
        .join(' and ') +
      ' mm (x / y / z bounds).',
  }
  $('info').textContent = absent ? 'Absent in this design.' : info[g] || desc
  if (open) {
    $('inspect').open = true
    $('inspect').scrollIntoView({ block: 'nearest' })
  }
}
const badge = (s) => '<div class="small">' + s + '</div>'
const opt = (id, label, values, value) =>
  '<label class="field">' +
  label +
  '<select id="' +
  id +
  '">' +
  values
    .map(
      ([k, n]) =>
        '<option value="' + k + '" ' + (k == value ? 'selected' : '') + '>' + safe(n) + '</option>',
    )
    .join('') +
  '</select></label>'
const block = (id, label, content, show = false) =>
  '<details id="' +
  id +
  '" ' +
  (show ? 'open' : '') +
  '><summary>' +
  label +
  '</summary>' +
  content +
  '</details>'
const row = (label, values, u = '') =>
  '<div class="kv"><span>' +
  label +
  '</span><b>' +
  values.map((x, i) => (i ? '<em>/ ' + x + '</em>' : x)).join(' ') +
  ' ' +
  u +
  '</b></div>'
function pack({ f, d }, index) {
  if (!f.ok) return ''
  const port = (e) => e.type + ' · ' + fmt(e.w) + ' × ' + fmt(e.h) + ' · ' + fmt(e.A) + ' mm²'
  const run = (e) => e.path + ' · ' + fmt(e.s) + ' + ' + fmt(e.t)
  const v = (k, val, u) => row(k, [val], u)
  const delta = Object.entries(changes(d))
  return (
    '<div class="envelope"><b>' +
    (compare ? (index ? 'B · ' : 'A · ') : '') +
    parentName(d) +
    ' → ' +
    title(d) +
    '</b><br>' +
    f.status +
    '<br>' +
    f.interface +
    ' · hardware requires specification</div>' +
    v('Parent core', fmt(f.nominal), 'mm³') +
    (d.drawing
      ? badge(
          'DXF in mm · source WE (' +
            basis(d).weCentre.join(', ') +
            ', 0). Map to view by adding (' +
            basis(d).move.join(', ') +
            ', 0). Source length ' +
            fmt(basis(d).length) +
            ' mm. Native STEP keeps drawing coordinates.',
        )
      : '') +
    v('Core x', fmt(f.a.end) + ' → ' + fmt(f.b.end)) +
    v('Chamber L × W', fmt(f.c.L) + ' × ' + fmt(f.c.W)) +
    v('Untrimmed plan', fmt(f.c.plan), 'mm²') +
    v('WE corner clearance', fmt(f.c.clear)) +
    v('Gap / rigid insert', fmt(f.gap) + ' / ' + fmt(f.spacer)) +
    v('In · straight + transition', run(f.a)) +
    v('Out · straight + transition', run(f.b)) +
    v('Core faces in / out', fmt(f.a.section) + ' / ' + fmt(f.b.section), 'mm²') +
    v('Join x', fmt(f.a.join) + ' / ' + fmt(f.b.join)) +
    (f.volume === null
      ? badge('System schematic. Terminals and occupied envelope unknown.')
      : v('Terminal x', fmt(f.inlet) + ' → ' + fmt(f.outlet)) +
        v('Inlet', port(f.tin)) +
        v('Outlet', port(f.tout)) +
        v('Added primary', fmt(f.extension), 'mm³') +
        (f.secondary ? v('Separate liquid', fmt(f.secondary), 'mm³') : '') +
        v('Hardware', f.envelope.span.map(fmt).join(' × '))) +
    (f.p
      ? badge(
          (f.junction || 'Side junction') +
            ' at (' +
            f.p.map(fmt).join(', ') +
            ') mm. ' +
            f.wet +
            '. ' +
            (f.service || ''),
        )
      : '') +
    badge(
      'Envelopes include visible and hidden solids. Hoses, wire bends and tool space excluded. Volumes use sampled curves. Terminal areas use nominal profiles.',
    ) +
    (!reference && delta.length
      ? block(
          'diff' + index,
          'Changes from parent',
          delta.map(([k, [x, y]]) => v(safe(k), safe(x) + ' → ' + safe(y))).join(''),
        )
      : '')
  )
}
function update() {
  sync()
  const { f, d, i } = state[0],
    list = panes(),
    multi = compare ? 'A / B · ' : ''
  let errors = list
    .map(({ f }, j) =>
      !f.ok
        ? '<div class="errors">' +
          (compare ? (j ? 'B · ' : 'A · ') : '') +
          safe(f.error) +
          ' Preview and export paused.</div>'
        : '',
    )
    .join('')
  let warns = list
    .map(({ f }, j) =>
      f.warnings.length
        ? '<div class="warn">' + (compare ? (j ? 'B · ' : 'A · ') : '') + f.warnings.join(' ') + '</div>'
        : '',
    )
    .join('')
  $('validity').innerHTML =
    (reference
      ? 'CFD reference — core only'
      : f.unedited
        ? 'Historical CFD · source core only'
        : 'Not simulated · exploratory') +
    (f.unedited
      ? '<div class="source">' +
        basis(d).shearCV +
        '% shear CV · ' +
        basis(d).speedCV +
        '% speed CV · ' +
        basis(d).fullDP +
        ' Pa<br>WE aligned by Δ(x, y) = (' +
        basis(d).move.join(', ') +
        ') mm</div>'
      : '') +
    errors +
    warns
  if (errors && !reference)
    $('validity').innerHTML += '<button class="wide" id="restore">Restore parent dimensions</button>'
  if ($('restore'))
    $('restore').onclick = () => {
      if (confirm('Restore this variant’s chamber, gap and end geometry?')) {
        d.ge = seed(d).ge
        refresh()
      }
    }
  $('refsec').hidden = !f.p
  $('blank').hidden = f.section == null
  $('longsec').disabled = !f.ok
  $('blank').textContent = f.area ? 'CE section' : 'Blank section'
  const scope =
    f.extension === null
      ? 'Schematic only. '
      : f.extension > 0
        ? 'Proposed extension. '
        : 'Proposed electrode layout. '
  $('note').textContent =
    (reference && i >= 0 ? scope : '') +
    (d.pair
      ? 'Independent inlet RE and outlet CE. Shared module length where applicable.'
      : models[i]?.note || '')
  const met = (label, fn, unit) =>
    row(
      label,
      list.map(({ f }) => (f.ok ? fmt(fn(f)) : '—')),
      unit,
    )
  $('metrics').innerHTML = reference
    ? '<div class="source">' +
      multi +
      'Fine mesh · ' +
      list.map((s) => s.d.parent).join(' / ') +
      ' · 0.5 mL/min</div>' +
      evidence
        .map((r) =>
          row(
            r[0],
            list.map((s) => r[s.d.parent === 'TAP' ? 2 : 3]),
            r[1],
          ),
        )
        .join('') +
      '<div class="source">Water at nominal 20 °C · WE wall only<br>Compiled CFD notes, pp. 372–410 &amp; 622–642.</div>'
    : '<div class="source">' +
      multi +
      'Computed geometry · sampled surfaces</div>' +
      met('Core volume', (f) => f.core, 'mm³') +
      met('Connected liquid', (f) => f.volume, 'mm³') +
      met('Corner clearance', (f) => f.c.clear, 'mm') +
      met('Gap', (f) => f.gap, 'mm')
  if (reference && i >= 0) {
    $('metrics').innerHTML +=
      '<div class="source"><b>' +
      title(d) +
      ' · Concept geometry</b><br>Assembly performance has not been simulated.</div>'
    if (f.extension > 0)
      $('metrics').innerHTML +=
        met('Core volume', (f) => f.core, 'mm³') + met('Connected liquid', (f) => f.volume, 'mm³')
    if (f.secondary) $('metrics').innerHTML += met('Separate liquid', (f) => f.secondary, 'mm³')
  }
  if (!reference) {
    let hist = list
      .map(({ f, d }, j) => {
        if (!f.unedited) return ''
        let r = basis(d)
        return (
          '<div class="envelope"><b>' +
          (compare ? (j ? 'B · ' : 'A · ') : '') +
          r.id +
          ' · Fine CFD</b>' +
          row('WE shear CV', [r.shearCV], '%') +
          row('Speed CV · z = 0.2', [r.speedCV], '%') +
          row('Full static Δp', [r.fullDP], 'Pa') +
          '<div class="source">Compiled CFD pp. ' +
          r.resultPages +
          ' · 0.5 mL/min · no-slip WE wall. Setup pp. ' +
          r.setupPages +
          '.</div></div>'
        )
      })
      .join('')
    $('metrics').innerHTML = hist + $('metrics').innerHTML
  }
  if (f.ok || compare)
    $('metrics').innerHTML +=
      met('WE area', () => 100, 'mm²') +
      (list.some((s) => s.i >= 0)
        ? met('CE area', (f) => f.area, 'mm²') +
          met('WE / CE', (f) => f.ratio, '×') +
          met('CE to WE', (f) => f.dist, 'mm') +
          met('RE to WE', (f) => f.ref, 'mm')
        : '')
  $('packing').innerHTML = list.map(pack).join('')
  $('parentname').textContent = reference
    ? 'COMB-' + refParent + '-4-FL-W4 · Locked core' + (i >= 0 ? ' + ' + title(d) + ' concept' : '')
    : d.uid + ' · ' + parentName(d) + ' · ' + title(d) + (f.unedited ? ' · Source CFD' : ' · Not simulated')
  $('foot').textContent = 'Flow +X  ·  Gap ' + fmt(d.ge.gap) + ' mm  ·  R3'
  for (let key of ['glb', 'png', 'json']) $(key).disabled = !f.ok
  $('step').hidden = !reference && !f.unedited && !(f.ok && f.sample && assets[f.sample])
  $('step').textContent = reference
    ? 'STEP · Locked fluid core'
    : f.unedited
      ? 'STEP · Native DXF fluid'
      : 'STEP · ' + (f.sample || '') + ' liquid'
  $('exportnote').textContent = f.ok
    ? (reference
        ? 'STEP contains the unchanged parent fluid only. '
        : f.unedited
          ? 'STEP uses source coordinates and the original WE partition. JSON and GLB align the WE with W4. '
          : f.sample && assets[f.sample]
            ? 'STEP matches the checked example. Check electrode and terminal faces after CAD import. '
            : 'Custom STEP requires a separate CAD check. ') +
      'GLB uses metres and whole visible parts in displayed positions. Cuts and labels are excluded. JSON stores the assembled design.'
    : 'Resolve geometry issues before export.'
  if ($('currentPlan'))
    $('currentPlan').textContent = f.ok
      ? 'Plan ' +
        fmt(f.c.L) +
        ' × ' +
        fmt(f.c.W) +
        ' mm · ' +
        fmt(f.c.plan) +
        ' mm² · WE margin ' +
        fmt(f.c.clear) +
        ' mm'
      : 'Invalid geometry'
  if ($('stack'))
    $('stack').textContent =
      'Rigid insert ' +
      fmt(d.ge.gap - 2 * d.ge.seal) +
      ' mm + two ' +
      fmt(d.ge.seal) +
      ' mm sheets. Window underside z = ' +
      fmt(d.ge.gap) +
      ' mm.'
  if ($('ends'))
    $('ends').textContent = f.ok
      ? 'Core x = ' +
        fmt(f.a.end) +
        ' to ' +
        fmt(f.b.end) +
        ' mm · straights ' +
        fmt(f.a.s) +
        ' / ' +
        fmt(f.b.s) +
        ' mm. Terminal x = ' +
        fmt(f.inlet) +
        ' / ' +
        fmt(f.outlet) +
        ' mm.'
      : 'Check the active settings.'
  if ($('fitSummary'))
    $('fitSummary').textContent = f.ok
      ? f.interface +
        ' · ' +
        (f.volume === null ? 'System schematic' : f.envelope.span.map(fmt).join(' × ') + ' mm')
      : 'Review dimensions'
  inspect(selected, '', 0, false)
  views.forEach(fillScene)
}
function refresh() {
  cut = false
  section()
  sidebar()
  fit()
}
function sidebar() {
  sync()
  let { d, i } = state[0],
    g = d.ge,
    e = d.el,
    opened = new Set([...document.querySelectorAll('#params details[open]')].map((o) => o.id))
  let names = library.map((d, k) => [k, d.uid + ' · ' + d.name + ' · ' + title(d)])
  let handlers = []
  function bind(id, fn) {
    handlers.push(
      () =>
        ($(id).onchange = (ev) => {
          fn(ev.target.value, ev.target)
          refresh()
        }),
    )
  }
  function choice(id, label, data, val, fn) {
    bind(id, fn)
    return opt(id, label, data, val)
  }
  function button(id, label, fn, cls = '') {
    handlers.push(() => ($(id).onclick = fn))
    return '<button id="' + id + '" class="' + cls + '">' + label + '</button>'
  }
  function check(id, label, o, k, fn) {
    bind(id, (_, el) => {
      o[k] = el.checked
      fn?.()
    })
    return (
      '<label class="check"><input id="' +
      id +
      '" type="checkbox" ' +
      (o[k] ? 'checked' : '') +
      '>' +
      label +
      '</label>'
    )
  }
  function range(o, k, l, [a, b, step], prefix = '') {
    let id = prefix + k
    handlers.push(() => {
      $(id).oninput = (ev) => {
        o[k] = +ev.target.value
        $(id + 'val').textContent = fmt(o[k])
        update()
      }
      $(id).onchange = () => {
        if (!cut) fit()
      }
    })
    return (
      '<label class="row" for="' +
      id +
      '">' +
      l +
      '<output id="' +
      id +
      'val">' +
      fmt(o[k]) +
      '</output></label><input type="range" id="' +
      id +
      '" min="' +
      a +
      '" max="' +
      b +
      '" step="' +
      step +
      '" value="' +
      o[k] +
      '">'
    )
  }
  function picker() {
    const label = reference ? 'Inspect electrode concept' : 'Electrode preset'
    const none = reference ? 'None · hydraulic core' : 'Core only · WE surface'
    bind('case0', (v) => {
      if (reference) overlayID = +v
      else select(d, +v)
    })
    const families = new Map()
    models.forEach(({ group, id, name }, j) => {
      if (!families.has(group)) families.set(group, [])
      families
        .get(group)
        .push(
          '<option value="' +
            j +
            '"' +
            (j === i ? ' selected' : '') +
            '>' +
            safe(id + ' · ' + name) +
            '</option>',
        )
    })
    const options = [...families]
      .map(([group, items]) => '<optgroup label="' + safe(group) + '">' + items.join('') + '</optgroup>')
      .join('')
    return (
      '<label class="field">' +
      label +
      '<select id="case0"><option value="-1">' +
      none +
      '</option>' +
      options +
      '</select></label>'
    )
  }
  $('heading').textContent = reference ? 'Reference designs' : 'Exploratory design'
  $('core').textContent = panes().some((o) => o.i >= 0) ? 'Electrodes' : 'Fluid & WE'
  if (reference) {
    $('choices').innerHTML =
      '<div class="seg">' +
      ['TAP', 'CUR']
        .map((n) =>
          button(
            n.toLowerCase(),
            n + ' W4',
            () => {
              refParent = n
              refresh()
            },
            refParent === n ? 'active' : '',
          ),
        )
        .join('') +
      '</div>' +
      button('duplicate', 'Duplicate to Exploratory', () => addCopy(d), 'primary wide') +
      picker()
    $('params').innerHTML = ''
  } else {
    $('choices').innerHTML =
      choice('variant', compare ? 'Design A · editable' : 'Session variant', names, active, (v) => {
        if (+v === other) other = active
        active = +v
      }) +
      (compare
        ? choice(
            'variantB',
            'Design B · comparison',
            [[-1, 'Original ' + parentName(d)], ...names.filter(([j]) => j !== active)],
            other,
            (v) => (other = +v),
          )
        : '') +
      '<div class="twins">' +
      button('clone', 'Duplicate', () => addCopy(d)) +
      button('import', 'Open JSON', () => $('loadFile').click()) +
      '</div>' +
      opt(
        'drawing',
        'New variant from DXF',
        [['', 'Choose source drawing…'], ...catalog.map((r) => [r.id, r.id])],
        '',
      ) +
      (d.pair
        ? badge('<b>' + title(d) + '</b> · Custom pair') +
          button(
            'unpair',
            'Return to preset library',
            () => {
              select(d, i)
              refresh()
            },
            'wide',
          )
        : picker())
    $('drawing').onchange = (e) => {
      if (e.target.value) addCopy(startDXF(e.target.value, 'DXF'), true)
    }
    let ch =
      choice(
        'shape',
        'Chamber plan',
        [
          ['rectangle', 'Rectangle'],
          ['square', 'Square'],
          ['rounded', 'Rounded rectangle'],
          ['circle', 'Circle'],
        ],
        g.shape,
        (v) => {
          g.shape = v
        },
      ) + check('equal', 'Hold nominal plan at 196 mm²', g, 'equal')
    if (!g.equal || ['rounded', 'rectangle'].includes(g.shape))
      ch += range(
        g,
        'len',
        g.shape === 'circle' ? 'Diameter' : g.shape === 'square' ? 'Side' : 'Length',
        [10, 20, 0.1],
      )
    if (!g.equal && ['rounded', 'rectangle'].includes(g.shape))
      ch += range(g, 'wid', 'Width', [10, 18, 0.05])
    if (g.shape === 'rounded') ch += range(g, 'radius', 'Corner radius', [0.25, 9, 0.05])
    ch +=
      '<div class="small" id="currentPlan"></div>' +
      badge('WE stays at (13, 2, 0). Nominal plan precedes trimming at the transition chords.')
    let height =
      range(g, 'gap', 'Liquid gap', [0.5, 2.5, 0.05]) +
      range(g, 'seal', 'Compressed sheet · each', [0.05, 0.2, 0.01]) +
      '<div class="small" id="stack"></div>'
    function end(key) {
      let o = g[key],
        r = (...args) => range(o, ...args, key)
      let s = choice(
        key + 'path',
        'In-plane transition',
        [
          ['linear', 'Linear taper'],
          ['cubic', 'Cubic smoothstep'],
          ['abrupt', 'Abrupt step'],
        ],
        o.path,
        (v) => (o.path = v),
      )
      if (o.path !== 'abrupt') s += r('t', 'Transition length', [0.5, 7, 0.1])
      if (g.fixed === 'straight') s += r('s', 'Straight length', [0.5, 6, 0.001])
      s +=
        r('width', 'Core face width', [1, 6, 0.1]) +
        choice(
          key + 'tube',
          'External terminal section',
          [
            ['none', 'No additional module'],
            ['rect', 'Rectangle'],
            ['round', 'Rounded rectangle'],
            ['obround', 'Obround'],
            ['ellipse', 'Ellipse'],
            ['circle', 'Circular bore'],
          ],
          o.tube,
          (v) => (o.tube = v),
        )
      if (o.tube !== 'none') {
        s += check(key + 'match', 'Target 4 mm² terminal area', o, 'match')
        if (o.tube === 'circle') {
          if (!o.match) s += r('diam', 'Measured tube ID', [1, 5, 0.01])
          else s += badge('Ø2.256758 mm · loft outside the core')
        } else {
          s += r('height', 'Terminal height', [0.5, 4, 0.05])
          if (!o.match) s += r('breadth', 'Terminal width', [1, 7, 0.05])
          if (o.tube === 'round') s += r('rad', 'Terminal radius', [0.05, 1.8, 0.05])
        }
        s +=
          r('loft', 'External loft length', [1, 8, 0.25]) +
          r('lead', 'Terminal straight', [1, 8, 0.25]) +
          badge('Adds 0.40 mm face seat beyond the current terminal. Verify the retention detail.')
      }
      return s
    }
    let ports = choice(
      'fixed',
      'Length constraint',
      [
        ['total', 'Fixed total · derive straights'],
        ['straight', 'Fixed straights · derive total'],
      ],
      g.fixed,
      (v) => (g.fixed = v),
    )
    if (g.fixed === 'total') ports += range(g, 'total', 'Core length', [22, 38, 0.1])
    ports +=
      check('linked', 'Linked inlet and outlet', g, 'linked', () => {
        if (!g.linked) g.right = structuredClone(g.left)
      }) +
      badge('Core face height follows the liquid gap. External terminals can use a different height.') +
      (g.linked
        ? end('left')
        : block('inEnd', 'Inlet', end('left'), true) + block('outEnd', 'Outlet', end('right'))) +
      '<div class="small" id="ends"></div>'
    let electrodes = inputFields(d)
      .map(([k, label, rr]) => range(e, k, label, rr))
      .join('')
    if (i >= 0 && i <= 5) {
      let down = e.rx > 13
      electrodes =
        choice(
          'tap',
          'Reference junction',
          [
            ['side', 'Flush sidewall'],
            ['floor', 'Flush floor'],
            ['roof', 'Flush roof'],
          ],
          d.tap,
          (v) => {
            d.tap = v
            e.rx = v === 'side' ? (down ? 19.5 : 6.5) : down ? 21.5 : 4.5
          },
        ) +
        choice(
          'direction',
          'RE position',
          [
            [0, 'Upstream'],
            [1, 'Downstream'],
          ],
          +down,
          (v) => {
            if (+v !== +down) e.rx = fmt(26 - e.rx)
          },
        ) +
        electrodes
    }
    if (i === 6) electrodes += check('mirror', 'Mirror CE to inlet', e, 'mirror')
    const donor = (k, label, ids) =>
      choice(
        k,
        label,
        ids.map((j) => [j, models[j].id + ' · ' + models[j].name]),
        d[k],
        (v) => {
          d[k] = +v
          customPair(d)
        },
      )
    let advanced =
      check('pair', 'Pair compatible end modules', d, 'pair', () => {
        if (d.pair) customPair(d)
        else select(d, i)
      }) +
      (d.pair
        ? donor('re', 'Inlet RE from', [9, 11, 14]) +
          donor('ce', 'Outlet CE from', [8, 9, 11, 12, 14, 16, 17])
        : '') +
      badge('Only modules sharing 4 × 1 mm W4 interfaces can be mixed. Parameters reset on pairing.')
    electrodes +=
      (i < 0 ? badge('Choose a preset above or pair end modules below.') : '') +
      block('advanced', 'Advanced pairing', advanced, d.pair)
    $('params').innerHTML =
      block('chamber', 'Chamber · mm', ch) +
      block('height', 'Height & spacer', height) +
      block('ports', 'Transitions & ports', ports) +
      block('electrodes', 'Electrodes', electrodes, d.pair) +
      block(
        'mechanical',
        'Mechanical assembly',
        '<div id="fitSummary" class="small"></div>' +
          badge(
            'Common base, window and rear platen. Change the insulating cassette and compressed sheets as a set. Studs register on 20 × 26 mm centres for W4.',
          ) +
          button(
            'highlightKit',
            'Show exchangeable parts',
            () => {
              preset('exp')
              swap = true
              layers()
              views.forEach(fillScene)
            },
            'wide',
          ),
      ) +
      block(
        'naming',
        'Name & lineage',
        '<label class="field">Variant name<input type="text" id="name" maxlength="48" value="' +
          safe(d.name) +
          '"></label>' +
          badge(d.uid + ' · Source ' + parentName(d) + '. Export JSON before closing this tab.'),
      )
    $('params').insertAdjacentHTML(
      'beforeend',
      block(
        'samples',
        'Open an example',
        opt(
          'example',
          'Creates a new session variant',
          [['', 'Choose an example…'], ...examples.map((t, i) => [String(i + 1), t.uid + ' · ' + t.name])],
          '',
        ) + badge('X01–X04 include checked STEP files. X05–X06 are sampled terminal previews.'),
      ),
    )
    $('example').onchange = (e) => {
      if (e.target.value) addCopy(examples[+e.target.value - 1], true)
    }
    bind('name', (v) => (d.name = v.trim() || parentName(d)))
    opened.forEach((k) => {
      if ($(k)) $(k).open = true
    })
  }
  handlers.forEach((h) => h())
  update()
}
function addCopy(origin, loaded = false) {
  let d = structuredClone(origin)
  d.uid = 'V' + String(++counter).padStart(3, '0')
  if (!loaded && origin.uid !== 'REF') d.name = (origin.name + ' copy').slice(0, 48)
  if (library.length) other = active
  active = library.push(d) - 1
  if (loaded || (origin.uid === 'REF' && origin.el.i < 0)) saved.set(d, JSON.stringify(d))
  if (reference) switchTo(false, true)
  else {
    if (compare) $('compare').click()
    refresh()
  }
  document.querySelector('aside').scrollTop = 0
}
function switchTo(ref, fresh = false) {
  if (ref === reference) return
  let v = views[0]
  mem[reference] = {
    compare,
    mode,
    ghost,
    labels,
    dims,
    cut,
    flip,
    swap,
    selected,
    visible: { ...visible },
    view,
    ortho,
    plane: $('plane').value,
    at: $('offset').value,
    pos: v.cam.position.clone(),
    target: v.ctrl.target.clone(),
    zoom: v.cam.zoom,
    scroll: document.querySelector('aside').scrollTop,
    open: [...document.querySelectorAll('aside details[open]')].map((el) => el.id),
  }
  if (compare) $('compare').click()
  reference = ref
  if (!ref && !library.length) {
    let d = newDesign(refParent, 'V' + String(++counter).padStart(3, '0'))
    library.push(d)
    saved.set(d, JSON.stringify(d))
  }
  sync()
  const a = fresh ? null : mem[ref]
  on('reference', ref)
  on('explore', !ref)
  view = a?.view || 'iso'
  ortho = a?.ortho ?? true
  swap = a?.swap ?? false
  selected = a?.selected || 'fluid'
  labels = a?.labels ?? true
  dims = a?.dims ?? false
  on('labels', labels)
  on('measure', dims)
  $('proj').textContent = ortho ? 'Ortho' : 'Perspective'
  views.forEach(camera)
  for (let el of document.querySelectorAll('aside details')) el.open = false
  preset(a?.mode || 'core')
  if (a?.compare) $('compare').click()
  if (a) {
    ghost = a.ghost
    visible = { ...a.visible }
    cut = a.cut
    $('plane').value = a.plane
    section(true)
    flip = a.flip
    $('offset').value = a.at
    section()
    layers()
  }
  sidebar()
  fit()
  if (a) {
    lock = true
    for (let v of views) {
      v.cam.position.copy(a.pos)
      v.ctrl.target.copy(a.target)
      v.cam.zoom = a.zoom
      v.ctrl.update()
      v.cam.updateProjectionMatrix()
    }
    lock = false
    draw()
    for (let id of a.open) if (id && $(id)) $(id).open = true
  }
  document.querySelector('aside').scrollTop = a?.scroll || 0
}
$('reference').onclick = () => switchTo(true)
$('explore').onclick = () => switchTo(false)
$('reset').onclick = () => {
  let { d } = state[0]
  if (reference) overlayID = -1
  else {
    if (
      saved.get(d) !== JSON.stringify(d) &&
      !confirm('Discard unsaved changes to ' + d.uid + ' and return to ' + parentName(d) + '?')
    )
      return
    let q = (library[active] = seed(d))
    saved.set(q, JSON.stringify(q))
  }
  if (compare) $('compare').click()
  if (!ortho) $('proj').click()
  swap = dims = false
  labels = true
  view = 'iso'
  selected = 'fluid'
  on('measure', false)
  on('labels', true)
  $('plane').value = 'y'
  section(true)
  sidebar()
  preset('core')
  document.querySelector('aside').scrollTop = 0
}
try {
  on('reference', true)
  makeView(0)
  section(true)
  preset('core')
  sidebar()
  new ResizeObserver(() => fit()).observe($('stage'))
} catch (err) {
  $('toast').hidden = false
  $('toast').textContent = '3D view unavailable. Enable WebGL 2 in a recent desktop browser. ' + err.message
  throw err
}
