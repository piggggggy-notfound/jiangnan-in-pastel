import { skylight } from './skylight.mjs'
import { grow } from './arbor.mjs'
// World coordinates in metres. X is the ridge direction, Y is up, +Z faces the lane.
export function build(id) {
  let crownShape = null
  let state = 30983 + id * 2311
  const rnd = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296,
    r = (a, b) => a + (b - a) * rnd(),
    pick = (a) => a[Math.floor(rnd() * a.length)]
  const { sin, cos, PI, sqrt } = Math,
    T = PI * 2
  const a = (p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]],
    s = (p, k) => [p[0] * k, p[1] * k, p[2] * k],
    d = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]],
    m = (p, q, k) => a(p, s(d(q, p), k)),
    cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
    unit = (p) => s(p, 1 / (Math.hypot(...p) || 1))
  const X = [1, 0, 0],
    Y = [0, 1, 0],
    Z = [0, 0, 1]
  const hues = new Map()
  function hue(c) {
    if (Array.isArray(c)) return c
    if (!hues.has(c))
      hues.set(
        c,
        [0, 2, 4].map((i) => {
          let t = parseInt(c.slice(i, i + 2), 16) / 255
          return t < 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4
        }),
      )
    return hues.get(c)
  }
  const tint = (c, v) => s(hue(c), v),
    vary = (c, f = 0.21) => tint(c, r(1 - f, 1 + f))
  let groups = [],
    g
  function begin(name) {
    g = { name, p: [], n: [], c: [], idx: [], uv: [] }
    groups.push(g)
    return g
  }
  let ferry = null
  function use(h) {
    g = ferry || h
  }
  function v(p, n, c) {
    const i = g.p.length / 3
    if (g.flex) g.uv.push(...g.flex(p))
    g.p.push(...pos(p))
    g.n.push(...dir(n))
    g.c.push(...hue(c))
    return i
  }
  function tri(p, q, t, col, cc = col) {
    const n = unit(cross(d(q, p), d(t, p))),
      i = v(p, n, col)
    v(q, n, col)
    v(t, n, cc)
    g.idx.push(i, i + 1, i + 2)
  }
  function quad(p, q, t, l, col, cc = col) {
    const n = unit(cross(d(q, p), d(l, p))),
      i = v(p, n, col)
    v(q, n, col)
    v(t, n, cc)
    v(l, n, cc)
    g.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  // Grain along each piece of timber. One UV unit is one metre.
  // The longitudinal coordinate of a crosscut is offset by 20.
  function woodStart([x, y, z]) {
    const q = Math.sin(103.11 * x + 213.5 * y + 174.4 * z) * 8571.983
    return [1 + 4 * (q - Math.floor(q)), 0.5 + 3 * (q * 25 - Math.floor(q * 25))]
  }
  function sawn(x, y, z, w, h, b, col, rot) {
    const dirs = [[cos(rot), 0, -sin(rot)], Y, [sin(rot), 0, cos(rot)]],
      dims = [w, h, b]
    const k = dims.indexOf(Math.max(...dims)),
      i = (k + 1) % 3,
      j = (k + 2) % 3
    const A = dirs[k],
      B = dirs[i],
      C = dirs[j],
      l = dims[k] / 2,
      u = dims[i] / 2,
      o = dims[j] / 2,
      P = [x, y, z]
    const [t0, t1] = woodStart(P),
      bevel = Math.min(0.01, Math.min(u, o) * 0.19)
    const ring = [
      [u - bevel, -o],
      [u, -o + bevel],
      [u, o - bevel],
      [u - bevel, o],
      [-u + bevel, o],
      [-u, o - bevel],
      [-u, -o + bevel],
      [-u + bevel, -o],
    ]
    const pos = ([f, h], t) => a(a(P, s(A, t)), a(s(B, f), s(C, h)))
    let v0 = t1
    for (let n = 0; n < 8; n++) {
      let f = ring[n],
        h = ring[(n + 1) % 8]
      let v1 = v0 + Math.hypot(f[0] - h[0], f[1] - h[1])
      let color = n % 2 ? col : m(hue(col), hue('d79e60'), 0.13 + 0.08 * Math.cos(5 * n + t0))
      quad(pos(f, -l), pos(h, -l), pos(h, l), pos(f, l), color)
      g.uv.push(t0, v0, t0, v1, t0 + l * 2, v1, t0 + l * 2, v0)
      v0 = v1
      for (const sign of [-1, 1]) {
        const [p, q] = sign === 1 ? [f, h] : [h, f]
        tri(pos(p, l * sign), pos(q, l * sign), pos([0, 0], l * sign), tint(col, 0.89))
        g.uv.push(20 + p[0], p[1], 20 + q[0], q[1], 20, 0)
      }
    }
  }
  function box(x, y, z, w, h, b, col, rot = 0) {
    if (g.name === 'Timber') return sawn(x, y, z, w, h, b, col, rot)
    const u = [cos(rot) * w * 0.5, 0, -sin(rot) * w * 0.5],
      o = [sin(rot) * b * 0.5, 0, cos(rot) * b * 0.5],
      f = [x, y - h * 0.5, z],
      up = [0, h, 0]
    const e = [a(d(f, u), o), a(a(f, u), o), d(a(f, u), o), d(d(f, u), o)],
      l = e.map((p) => a(p, up))
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4
      quad(e[i], e[j], l[j], l[i], col)
    }
    quad(...l, col)
    quad(...e.reverse(), tint(col, 0.76))
  }
  function stick(p, q, rad, c, rad2 = rad, n = 7, cap = false) {
    const axis = unit(d(q, p)),
      u = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? Y : X)),
      b = cross(axis, u)
    const ix = g.p.length / 3,
      timber = g.name === 'Timber'
    const [start, ring] = timber ? woodStart(p) : [0, 0],
      length = timber ? Math.hypot(...d(q, p)) : 0
    for (let k = 0; k < n + Number(timber); k++) {
      const step = (k * T) / n,
        norm = a(s(u, cos(step)), s(b, sin(step)))
      v(a(p, s(norm, rad)), norm, c)
      v(a(q, s(norm, rad2)), norm, c)
      if (timber) g.uv.push(start, ring + rad * step, start + length, ring + rad * step)
    }
    for (let k = 0; k < n; k++) {
      let i = ix + 2 * k,
        j = ix + 2 * (timber ? k + 1 : (k + 1) % n)
      g.idx.push(i, j, i + 1, i + 1, j, j + 1)
    }
    if (cap)
      for (let k = 1; k < n - 1; k++)
        g.idx.push(ix, ix + 2 * k + 2, ix + k * 2, ix + 1, ix + k * 2 + 1, ix + 2 * k + 3)
  }
  function arc(fn, n, rad, c, rad2 = rad, sides = 6) {
    let p = fn(0)
    for (let i = 1; i <= n; i++) {
      const q = fn(i / n)
      stick(p, q, rad + ((rad2 - rad) * (i - 1)) / n, c, rad + ((rad2 - rad) * i) / n, sides)
      p = q
    }
  }
  function lathe(x, y, z, prof, c, n = 20) {
    for (let i = 1; i < prof.length; i++) {
      let [h0, w0] = prof[i - 1],
        [h1, w1, cc] = prof[i]
      for (let j = 0; j < n; j++) {
        const f = (h, w, k) => [x + w * cos((-T * k) / n), y + h, z + w * sin((-T * k) / n)]
        if (w0 === 0) tri([x, y + h0, z], f(h1, w1, j + 1), f(h1, w1, j), cc || c)
        else if (w1 === 0) tri(f(h0, w0, j), f(h0, w0, j + 1), [x, y + h1, z], cc || c)
        else quad(f(h0, w0, j), f(h0, w0, j + 1), f(h1, w1, j + 1), f(h1, w1, j), cc || c)
      }
    }
  }
  function block(x, y, z, w, h, b, c, k = 0.055, ang = 0) {
    const u = w * 0.5,
      t = b * 0.5
    const ring = [
      [-u + k, t],
      [u - k, t],
      [u, t - k],
      [u, -t + k],
      [u - k, -t],
      [-u + k, -t],
      [-u, -t + k],
      [-u, t - k],
    ]
    const at = (xx, zz, yy, f) => [
      x + (xx * cos(ang) + zz * sin(ang)) * f,
      yy + y,
      z + (zz * cos(ang) - xx * sin(ang)) * f,
    ]
    const bot = ring.map(([i, j]) => at(i, j, 0, 1)),
      mid = ring.map(([i, j]) => at(i, j, h - Math.min(k * 0.4, h * 0.4), 1)),
      top = ring.map(([i, j]) => at(i, j, h, 1 - Math.min(k / (w + b), 0.08)))
    for (let l = 0; l < 8; l++) {
      let j = (l + 1) % 8
      quad(bot[l], bot[j], mid[j], mid[l], c)
      quad(mid[l], mid[j], top[j], top[l], tint(c, 1.08))
      tri(top[l], top[j], [x, y + h, z], c)
    }
  }
  const timber = begin('Timber'),
    wall = begin('Plaster'),
    stone = begin('Stone'),
    iron = begin('Kiln'),
    paper = begin('Paper'),
    tile = begin('Roof'),
    grass = begin('Garden'),
    floor = begin('Ground'),
    cloth = begin('Cloth')
  const dark = '34282a',
    middle = '734929',
    oak = '946243',
    glaze = 'b2c7b3',
    pine = '574231',
    brown = '543323',
    pl = 'eddec2',
    tung = '885637'
  const rocks = ['8b8678', '9c9686', '979186', '706e6c', 'aba395', '888885'],
    slates = ['454e56', '46505a', '56616b', '4c535d', '5d636b', '414c59', '515966'],
    woods = ['805239', '79492c', '623a25', '815338', '66422f']
  function sweep(fn, radius, col, n = 18, N = 12, bore = false) {
    let prev = null,
      u = Z,
      last
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        axis = unit(d(fn(Math.min(1, t + 0.0001)), fn(Math.max(0, t - 0.0001))))
      if (Math.abs(axis[2]) > 0.99 && i === 0) u = X
      const b = unit(cross(axis, u))
      u = unit(cross(b, axis))
      const center = fn(t),
        ring = []
      for (let j = 0; j < N; j++) {
        const theta = (j * T) / N,
          normal = a(s(u, cos(theta)), s(b, sin(theta)))
        const p = a(center, s(normal, radius(t)))
        ring.push({ p, i: v(p, normal, col(t, j)) })
      }
      if (prev)
        for (let j = 0; j < N; j++) {
          const k = (j + 1) % N
          g.idx.push(prev[j].i, prev[k].i, ring[j].i, ring[j].i, prev[k].i, ring[k].i)
        }
      if (i === n && bore)
        for (let j = 0; j < N; j++) {
          const p = ring[j].p,
            q = ring[(j + 1) % N].p,
            f = m(p, center, 0.24),
            h = m(q, center, 0.24)
          quad(p, q, h, f, 'e7e5d6')
          tri(f, h, a(center, s(axis, -0.018)), '4a594b', '1c241e')
        }
      prev = ring
    }
  }
  const curve = (controls) => (t) => {
    const n = controls.length - 1,
      k = Math.min(n - 1, Math.floor(t * n)),
      u = t * n - k
    const p = controls[Math.max(0, k - 1)],
      q = controls[k],
      f = controls[k + 1],
      h = controls[Math.min(n, k + 2)]
    return q.map(
      (x, j) =>
        x +
        0.5 *
          u *
          (f[j] - p[j] + u * (2 * p[j] - 5 * x + 4 * f[j] - h[j] + u * (3 * (x - f[j]) + h[j] - p[j]))),
    )
  }
  function leaf(p, tip, w, c, side, bow, crease = 0.21) {
    // A curved central vein, folded cross section and pointed end
    const span = s(side, w),
      down = [0, -w * crease, 0]
    const f = m(p, tip, 0.385)
    f[1] += bow
    const h = m(p, tip, 0.702)
    h[1] += bow * 0.84
    for (let dir of [-1, 1]) {
      const e = a(a(f, s(span, dir)), down),
        ee = a(a(h, s(span, dir * 0.627)), down),
        shade = dir < 0 ? 0.89 : 1.07
      tri(p, e, f, tint(c, 0.67 * shade), tint(c, 0.96 * shade))
      quad(f, e, ee, h, tint(c, 0.94 * shade), tint(c, 1.14 * shade))
      tri(h, ee, tip, tint(c, 1.14 * shade), tint(c, 1.5 * shade))
    }
  }
  function blossom(center, dir, size, ivory = false) {
    const z = unit(dir),
      x = unit(cross(z, X)),
      y = cross(z, x)
    const polar = (theta, L, H) =>
      a(center, s(a(s(z, H), a(s(x, L * cos(theta)), s(y, L * sin(theta)))), size))
    for (let layer = 0; layer < (ivory ? 1 : 2); layer++) {
      let n = ivory ? 5 : layer ? 5 : 7
      for (let k = 0; k < n; k++) {
        const theta = (T * k) / n + 0.42 * layer,
          scale = (1 - 0.365 * layer) * r(0.86, 1.08)
        const c = ivory ? 'f6ebbf' : pick(['d23b31', 'cb3540', 'b11f24', 'ed6147']),
          outer = ivory ? 'fffcdd' : pick(['fe8c6b', 'fa705c', 'ed483c'])
        const f = polar(theta, 0.69 * scale, 0.26),
          g = polar(theta - 0.5, 0.81 * scale, 0.41 + 0.24 * layer),
          h = polar(theta + 0.5, 0.83 * scale, 0.41 + 0.26 * layer)
        const p = polar(theta - 0.23, scale, 0.53 + 0.25 * layer),
          q = polar(theta + 0.23, scale, 0.55 + 0.26 * layer)
        tri(center, g, f, tint(c, 0.68), c)
        tri(center, f, h, tint(c, 0.72), c)
        tri(f, g, p, c, outer)
        tri(f, p, q, c, outer)
        tri(f, q, h, c, outer)
      }
    }
    for (let k = 0; k < 6; k++)
      stick(
        polar(k, 0.085, 0.16),
        polar(k, 0.17, r(0.68, 0.91)),
        size * 0.046,
        'ecaa38',
        size * 0.09,
        5,
        true,
      )
  }
  let base = [0, 0, 0],
    yaw = 0,
    serial = 30
  const dir = ([x, y, z]) => [x * cos(yaw) + z * sin(yaw), y, z * cos(yaw) - x * sin(yaw)],
    pos = (p) => a(dir(crownShape ? crownShape(p) : p), base)
  function at(x, y, z, angle, fn) {
    const save = base,
      angle0 = yaw,
      old = g
    base = pos([x, y, z])
    yaw += angle
    fn()
    base = save
    yaw = angle0
    use(old)
  }
  const salt = 'e7ddbf',
    ivory = 'f5eed6',
    ink = '354049',
    jet = '2b302f',
    red = '9d3727',
    gold = 'd19d4f',
    clay = 'aa5533',
    grey = '9c9787',
    blue = '365976',
    green = '326353',
    glass = '476061'
  const B = (x, y, z, w, h, d, c, G = wall) => {
    use(G)
    box(x, y + h / 2, z, w, h, d, c)
  }
  const W = (x, y, z, w, h, d, c = middle) => B(x, y, z, w, h, d, c, timber)
  const S = (x, y, z, w, h, d, c = grey) => B(x, y, z, w, h, d, c, stone)
  const D = (x, y, z, w, h, d, c = oak) => B(x, y, z, w, h, d, c, iron)
  const rod = (p, q, b, c = middle, b2 = b, n = 7) => {
    use(iron)
    stick(p, q, b, c, b2, n, true)
  }
  function L(x, y, z, prof, c, n = 18) {
    use(iron)
    lathe(x, y, z, prof, c, n)
  }
  function orb(x, y, z, b, c, h = b, n = 9) {
    L(
      x,
      y,
      z,
      [
        [0, 0],
        [0.25 * h, 0.73 * b],
        [0.88 * h, b],
        [1.43 * h, 0.93 * b],
        [1.8 * h, 0.62 * b],
        [2 * h, 0],
      ],
      c,
      n,
    )
  }
  function pot(x, y, z, b, c = pick(['78513e', '92613d', '5d776b', '6d4231']), h = b * 1.64) {
    L(
      x,
      y,
      z,
      [
        [0, 0.62 * b],
        [0.17 * h, 0.787 * b],
        [0.61 * h, b],
        [0.82 * h, 0.82 * b],
        [0.88 * h, 0.62 * b],
        [0.923 * h, 0.72 * b, 'cea566'],
        [h, 0.73 * b],
        [h, 0.55 * b, 'c09a6d'],
        [h * 0.87, 0.52 * b, '312422'],
        [h * 0.87, 0, '383426'],
      ],
      c,
    )
  }
  function tuck(name, fn) {
    const o = g
    const group = begin(name)
    fn(group)
    use(o)
  }
  function motion(P, R, fn, weight = 0.91, root = P) {
    const k = serial++
    tuck('Twig_' + k, (h) => {
      h.wind = { id: k, points: [pos(P)], stiff: weight }
      h.flex = (p) => [Math.min(1, Math.max(0, (Math.hypot(...d(p, root)) - 0.025) / R)), 0]
      fn()
    })
  }
  function turf(x, z, b = 0.48, y = 0.015, c = '7a8539') {
    use(grass)
    for (let j = 0; j < 13; j++) {
      const f = j * 2.4,
        L = r(0.5, 1.18) * b,
        t = [x + r(-0.11, 0.11), y, z + r(-0.11, 0.11)]
      leaf(
        t,
        a(t, [0.61 * L * cos(f), L * r(0.1, 0.75), 0.61 * L * sin(f)]),
        L * 0.072,
        vary(c, 0.48),
        [-sin(f), 0.12, cos(f)],
        L * 0.34,
      )
    }
  }
  function rock(x, y, z, b, h = b, c = pick(rocks)) {
    use(stone)
    const n = 7,
      ring = (k, rad) =>
        Array.from({ length: n }, (_, j) => [
          x + b * rad * r(0.68, 1.14) * cos((-T * j) / n) + k * b * 0.17,
          y + h * k * r(0.91, 1.12),
          z + b * rad * r(0.58, 1) * sin((-T * j) / n),
        ])
    let base = ring(0, 1)
    for (const [k, scale] of [
      [0.31, 1],
      [0.79, 0.77],
      [1, 0.45],
    ]) {
      let top = ring(k, scale)
      for (let j = 0; j < n; j++) {
        let t = (j + 1) % n
        quad(base[j], base[t], top[t], top[j], tint(c, 0.63 + k * 0.39), vary(c))
        if (k === 1) tri(top[j], top[t], [x + b * 0.17, y + h, z], tint(c, 1.11))
      }
      base = top
    }
  }
  function pave(x, z, w, b, h = 0.22, y = 0, c = 'aaa28e') {
    S(x, y, z, w - 0.07, h - 0.028, b - 0.07, tint(c, 0.67))
    const n = Math.ceil(w / 0.57),
      p = Math.ceil(b / 0.53)
    use(stone)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < p; j++)
        block(
          x + w * ((i + 0.5) / n - 0.5),
          y + h - 0.089,
          z + b * ((j + 0.5) / p - 0.5),
          w / n - 0.014,
          0.089,
          b / p - 0.015,
          vary(c, 0.166),
          0.032,
        )
    for (let i = 0; i < n; i++)
      for (let f of [-1, 1])
        block(
          x + w * ((i + 0.5) / n - 0.5),
          y,
          z + f * (b / 2 - 0.04),
          w / n - 0.008,
          h - 0.09,
          0.094,
          vary(c, 0.3),
          0.01,
        )
  }
  function alley(w = 5, b = 4, x = 0, z = 0) {
    pave(x, z, w + 0.52, b + 0.54, 0.23)
    for (let i = 0; i < 72; i++) {
      let side = i % 3,
        px = x + (side === 0 ? r(-0.56, 0.56) * w : (side === 1 ? 1 : -1) * (w * 0.5 + r(0.1, 1.12))),
        pz = z + (side === 0 ? b * 0.5 + r(0.31, 1.15) : b * r(-0.51, 0.55))
      if (i % 4 === 0 && Math.abs(px - x) > w * 0.41) turf(px, pz, r(0.2, 0.57))
      else rock(px, 0, pz, r(0.047, 0.152), r(0.026, 0.121))
    }
    for (let i = 0; i < 12; i++) {
      use(stone)
      block(
        x + ((i % 4) - 1.5) * 0.53,
        0,
        z + b * 0.5 + 0.41 + 0.37 * Math.floor(i / 4),
        0.515,
        i < 4 ? 0.118 : r(0.028, 0.056),
        0.358,
        vary(grey),
        0.039,
        r(-0.037, 0.037),
      )
    }
  }
  tile.flex = (p) => p.course || [0, 0]
  const pitch = '485460'
  function roof(x, y, z, w, b, H, ridge = 1, curveH = 0.16, c = pitch) {
    // The four slopes meet at a common ridge. Individual courses and crest caps.
    let sides = [
      [
        [-1, 1],
        [1, 1],
      ],
      [
        [1, -1],
        [-1, -1],
      ],
      [
        [1, 1],
        [1, -1],
      ],
      [
        [-1, -1],
        [-1, 1],
      ],
    ]
    if (ridge === 1) sides = sides.slice(0, 2)
    for (const [k, [p, q]] of sides.entries()) {
      const nx = Math.max(5, Math.ceil((k < 2 ? w : b) / 0.185)),
        ny = Math.max(3, Math.ceil(Math.hypot(H, k < 2 ? b / 2 : (w * (1 - ridge)) / 2) / 0.299))
      const point = (u, t, v = 0) => {
        const xx = p[0] + (q[0] - p[0]) * u,
          zz = p[1] + (q[1] - p[1]) * u
        return [
          x + xx * w * 0.5 * (1 - t + ridge * t),
          y +
            H * t +
            curveH * (Math.pow(Math.abs(xx * zz), 5) * (1 - 0.62 * t) - 1.39 * sin(t * PI)) +
            v,
          z + zz * b * 0.5 * (1 - t),
        ]
      }
      use(tile)
      for (let j = 0; j < nx; j++) {
        const u = j / nx,
          l = (j + 1) / nx,
          cm = vary(c, 0.15)
        for (let i = 0; i < ny; i++) {
          const t = i / ny,
            e = (i + 1) / ny
          const patch = (u, t, h) => Object.assign(point(u, t, h), { course: [u * nx + 2, t * ny + 2] })
          quad(patch(u, t, 0.011), patch(l, t, 0.011), patch(l, e, 0), patch(u, e, 0), vary(cm, 0.195))
          quad(
            point(u, t, -0.014),
            point(l, t, -0.014),
            point(l, t, 0.011),
            point(u, t, 0.011),
            tint(c, 0.57),
          )
          stick(
            point(u, t, 0.031),
            point(u, e, 0.026),
            0.037 * (1 - 0.42 * t),
            vary(cm),
            0.03 * (1 - 0.42 * e),
            6,
          )
        }
        stick(point(u, -0.014, 0.021), point(u, 0.036, 0.021), 0.047, tint(c, 0.85), 0.045, 9, true)
        stick(point(u, -0.015, 0.021), point(u, -0.017, 0.021), 0.024, tint(c, 1.73), 0.021, 8, true)
        stick(point(u, 0, -0.066), point(l, 0, -0.066), 0.07, brown, 0.07, 7)
        quad(point(u, 0, -0.11), point(l, 0, -0.11), point(l, 0, 0.0), point(u, 0, 0.0), middle)
      }
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 5; j++)
          quad(
            point(i / 6, j / 5, -0.071),
            point(i / 6, (j + 1) / 5, -0.071),
            point((i + 1) / 6, (j + 1) / 5, -0.071),
            point((i + 1) / 6, j / 5, -0.071),
            brown,
          )
      if (k < 2)
        for (let side of [0, 1]) {
          arc((t) => point(side, t, 0.063), 12, 0.082, tint(c, 0.94), 0.064, 9)
          if (curveH > 0.08)
            arc((t) => point(side, -t * 0.078, 0.055 + 0.199 * t * t), 6, 0.083, ink, 0.035)
        }
    }
    if (ridge > 0) {
      use(tile)
      arc(
        (t) => [
          x + (t - 0.5) * w * ridge,
          y + H + 0.074 + curveH * 0.38 * Math.pow(Math.abs(2 * t - 1), 5),
          z,
        ],
        18,
        0.094,
        c,
        0.094,
        9,
      )
      for (let i of [-1, 1])
        stick(
          [x + i * w * ridge * 0.5, y + H + 0.06, z],
          [x + i * (w * ridge * 0.5 + 0.095), y + H + 0.117 + curveH * 0.63, z],
          0.107,
          ink,
          0.06,
          9,
          true,
        )
    } else
      L(
        x,
        y + H,
        z,
        [
          [0, 0.153],
          [0.18, 0.075],
          [0.28, 0.125],
          [0.421, 0],
        ],
        gold,
      )
  }
  function wallbox(x, y, z, w, h, b, c = salt, gable = 0) {
    B(x, y, z, w, h, b, c)
    S(x, y, z, w + 0.036, 0.21, b + 0.035, '817d71')
    if (gable)
      for (const f of [-1, 1]) {
        use(wall)
        let off = x + (f * w) / 2
        tri([off, y + h, z - b / 2], [off, y + h + gable, z], [off, y + h, z + b / 2], c)
      }
  }
  function win(x, y, z, w, h, style = 0, c = brown, bg = '71523e') {
    B(x, y, z, w, h, 0.065, id >= 20 && id <= 30 && bg === '71523e' ? 'ba9563' : bg, paper)
    for (let f of [-1, 1]) {
      W(x + (f * w) / 2, y - 0.06, z + 0.032, 0.064, h + 0.137, 0.104, c)
      W(x, y + ((f + 1) * h) / 2 - 0.04, z + 0.04, w + 0.168, 0.084, 0.127, c)
    }
    let n = style === 1 ? 3 : Math.max(4, Math.round(w / 0.136))
    for (let j = 1; j < n; j++) D(x + w * (j / n - 0.5), y, z + 0.049, 0.023, h, 0.028, c)
    for (let i of style === 1 ? [0.45, 0.79] : [0.125, 0.17, 0.75, 0.807])
      D(x, y + h * i, z + 0.056, w, 0.028, 0.031, c)
    if (style === 2)
      for (let k of [-1, 1]) {
        W(x + k * w * 0.71, y, z + 0.03, w * 0.32, h, 0.08, c)
        for (let i = 1; i < h / 0.105; i++)
          D(x + k * w * 0.71, y + i * 0.105, z + 0.081, w * 0.26, 0.043, 0.031, tint(c, 1.48))
      }
  }
  function rail(x, y, z, w, h = 0.62, c = brown) {
    for (const u of [0, 0.66, 1]) W(x, y + h * u, z, w + 0.045, 0.051, 0.064, c)
    let n = Math.ceil(w / 0.175)
    for (let i = 0; i <= n; i++)
      D(x + w * (i / n - 0.5), y, z, i % 4 ? 0.029 : 0.061, h + 0.083, 0.051, i % 4 ? c : oak)
  }
  function fabric(x, y, z, w, h, c, pattern = 0) {
    const point = (u, t) => [
      x + (u - 0.5) * w,
      y - t * h + 0.019 * t * sin(u * 16),
      z + (0.039 + 0.052 * t) * sin(u * 13.1) + 0.108 * t * t,
    ]
    motion(
      point(0.5, 0.8),
      h,
      () => {
        const n = pattern ? 22 : 12
        for (let i = 0; i < n; i++)
          for (let j = 0; j < 18; j++) {
            const a = i / n,
              b = (i + 1) / n,
              u = j / 18,
              v = (j + 1) / 18
            const mark = pattern && (j === 16 || j === 1 || (i % 5 === 3 && j % 5 === 4))
            quad(
              point(a, u),
              point(a, v),
              point(b, v),
              point(b, u),
              mark ? 'd8d9c8' : tint(c, 0.88 + 0.14 * cos(13 * a)),
            )
          }
      },
      1.6,
      [x, y, z],
    )
  }
  function pavilion(x, y, z, w, d, h, c = brown, solid = false) {
    for (let f of [-1, 1]) {
      W(x, y + h - 0.2, z + f * d * 0.5, w + 0.23, 0.156, 0.19, c)
      W(x + f * w * 0.5, y + h - 0.2, z, 0.17, 0.156, d + 0.12, c)
      for (let i of [-1, 1]) {
        const X = x + i * w * 0.5,
          Z = z + f * d * 0.5
        rod([X, y, Z], [X, y + h, Z], 0.095, c, 0.081, 12)
        L(
          X,
          y,
          Z,
          [
            [0, 0.156],
            [0.076, 0.172],
            [0.131, 0.126],
            [0.222, 0.106],
          ],
          grey,
          10,
        )
        for (let j of [0, 1, 2])
          D(
            X - i * j * 0.036,
            y + h - 0.423 + j * 0.086,
            Z,
            0.22 + j * 0.087,
            0.088,
            0.189,
            j === 1 ? gold : c,
          )
      }
    }
    if (solid) {
      wallbox(x, y, z, w, h - 0.07, d, salt)
      const n = Math.round(w / 1.56)
      for (let i = 0; i < n; i++)
        win(x + w * ((i + 0.5) / n - 0.5), y + 0.43, z + d * 0.5 + 0.017, (w / n) * 0.828, h - 0.94)
      for (let f of [1, -1])
        at(x + f * w * 0.5, y, z, (f * PI) / 2, () => win(0, 0.65, 0, d * 0.55, h - 1.07))
      win(x, y + 0.52, z - d * 0.5 - 0.05, w * 0.58, h - 0.964)
    }
  }
  function bowl(x, y, z, b, c) {
    L(
      x,
      y,
      z,
      [
        [0, 0.57 * b],
        [0.29 * b, 0.69 * b],
        [0.81 * b, b],
        [0.86 * b, 0.96 * b, 'f0daba'],
        [0.74 * b, 0.85 * b],
        [0.47 * b, 0],
      ],
      c,
    )
  }
  function basket(x, y, z, b, c = 'd59138') {
    L(
      x,
      y,
      z,
      [
        [0, b * 0.74],
        [b * 0.57, b],
        [b * 0.7, b, 'd7a967'],
        [b * 0.74, b * 0.89],
        [0.53 * b, 0, '594226'],
      ],
      '9b6b40',
    )
    for (let i = 0; i < 13; i++) {
      const f = i * 2.4,
        u = (i / 18) * b
      orb(
        x + cos(f) * u,
        y + b * (0.87 - (0.29 * u) / b),
        z + sin(f) * u,
        b * 0.18,
        vary(c),
        b * 0.169,
        7,
      )
    }
  }
  function jars(x, y, z, n, b = 0.208, c) {
    for (let i = 0; i < n; i++)
      pot(x + (i % 3) * b * 2.14, y, z + Math.floor(i / 3) * b * 2.14, r(0.72, 1.03) * b, c)
  }
  function wheel(x, y, z, radius, windmill = false) {
    const X = (t) => [x + cos(t) * radius, y + sin(t) * radius, z]
    const old = g,
      H = begin(windmill ? 'Sails' : 'Wheel')
    H.turn = [...pos([x, y, z]), windmill ? 0.175 : -0.37]
    const beam = (p, q, R, c) => stick(p, q, R, c, R, 6, true)
    if (!windmill)
      for (let f of [-1, 1]) arc((t) => a(X(T * t), [0, 0, 0.21 * f]), 40, 0.068, '704029', 0.068, 7)
    for (let i = 0; i < (windmill ? 4 : 18); i++) {
      const t = (T * i) / (windmill ? 4 : 18) + 0.57,
        p = X(t),
        u = unit(d(p, [x, y, z])),
        v = [-u[1], u[0], 0]
      const off = (l, b, h = 0) => a([x, y, z + h], a(s(u, l * radius), s(v, b)))
      if (windmill) {
        beam(off(0, 0), off(1, 0), 0.067, brown)
        beam(off(0.25, 0.39), off(1, 0.39), 0.028, oak)
        for (let j = 0; j < 14; j++)
          beam(off(0.25 + j * 0.057, 0), off(0.25 + j * 0.057, 0.426), 0.021, middle)
        quad(
          off(0.25, 0.038, -0.019),
          off(0.82, 0.038, -0.019),
          off(0.82, 0.366, -0.019),
          off(0.25, 0.366, -0.019),
          'dec99d',
        )
      } else {
        for (let v of [-0.21, 0.21]) beam(off(0.035, 0, v), off(0.97, 0, v), 0.047, tung)
        quad(off(0.846, 0, -0.27), off(1.07, 0, -0.27), off(1.07, 0, 0.27), off(0.846, 0, 0.27), oak)
      }
    }
    stick([x, y, z - 0.32], [x, y, z + 0.34], 0.164, brown, 0.162, 16, true)
    use(old)
  }
  function crown(tip, radius, colors, flower = '', weight = 1.8) {
    motion(
      tip,
      radius * 1.14,
      () => {
        const c = pick(colors)
        for (let j = 0; j < 13; j++) {
          const f = j * 2.4,
            mid = a(tip, s([0.57 * cos(f), r(-0.26, 0.56), 0.57 * sin(f)], radius))
          stick(tip, mid, 0.012, '725135', 0.004, 4)
          for (let i = 0; i < 11; i++) {
            const theta = f + i * 2.399,
              L = radius * r(0.24, 0.61),
              p = a(m(tip, mid, r(0.65, 1.23)), [r(-0.1, 0.1), r(-0.12, 0.14), r(-0.1, 0.1)])
            const end = a(p, [L * cos(theta), L * r(-0.85, 0.61), L * sin(theta)])
            leaf(
              p,
              end,
              L * r(0.18, 0.37),
              tint(pick([c, c, pick(colors)]), 0.66 + (p[1] - tip[1]) / radius + r(0, 0.63)),
              unit([-sin(theta), r(-0.72, 0.77), cos(theta)]),
              L * 0.22,
            )
          }
          if (flower && j % 2 === 0) {
            let pt = a(mid, s([cos(f), r(-0.15, 0.58), sin(f)], radius * 0.32))
            for (let i = 0; i < 4; i++) {
              const q = a(pt, [0.063 * cos(2 * i), 0.049 * sin(4 * i), 0.045 * sin(i)])
              for (let k = 0; k < 4; k++)
                tri(
                  q,
                  a(q, [0.054 * cos(k * 1.57), 0.048, 0.054 * sin(k * 1.57)]),
                  a(q, [0.058 * cos(k * 1.57 + 1.6), 0.052, 0.058 * sin(k * 1.57 + 1.6)]),
                  vary(flower),
                  tint(flower, 1.51),
                )
            }
          }
        }
      },
      weight,
      a(tip, [0, -0.19 * radius, 0]),
    )
  }
  const jade = ['3e642f', '7f9438', '6f8d3d', '405f37', '8eaa49'],
    maple = ['c43922', 'ac3823', 'ee732f', 'ca531e', 'eb9d35'],
    tea = ['32603b', '446343', '688541', '8b9637']
  function tree(x, y, z, h, pal = jade, flower = '', willow = false) {
    const saved = state
    const api = {
      small: id >= 30,
      r,
      pick,
      a,
      s,
      m,
      d,
      cross,
      unit,
      tint,
      curve,
      sweep,
      stick,
      turf,
      quad,
      tri,
      use,
      iron,
      begin,
      serial: () => serial++,
      pos,
      vertex: v,
      index: (...list) => g.idx.push(...list),
    }
    grow(api, x, y, z, h, pal, flower, willow, pal === maple, id >= 20 && id <= 30)
    state = (saved * 48271 + 17) >>> 0
  }
  function bouquet(x, y, z, c = 'da7167', b = 0.22) {
    pot(x, y, z, b, 'a8603a', b * 1.45)
    const p = [x, y + b * 2.23, z]
    for (let i = 0; i < 5; i++)
      rod([x, y + b, z], a(p, [0.1 * cos(i * 2), 0.07, 0.11 * sin(i * 2)]), 0.011, '406141')
    crown(p, b * 1.49, tea, c, 1.16)
  }
  function patch(x, y, z, b, h, c = '81923e', n = 36) {
    const ripe = h > 0.48
    motion(
      [x, y + h * 0.69, z],
      h,
      () => {
        for (let j = 0; j < n; j++) {
          let f = j * 2.4,
            p = [x + b * r(-1, 1), y, z + b * r(-1, 1)],
            H = h * r(0.64, 1.15),
            end = a(p, [0.224 * cos(f), H, 0.241 * sin(f)])
          stick(p, end, 0.014, c, 0.009, 4)
          for (let i = 0; i < 3; i++)
            leaf(
              m(p, end, i * 0.24),
              a(m(p, end, 0.41 + i * 0.17), [0.36 * cos(f + 3 * i), 0.116, 0.37 * sin(f + 3 * i)]),
              0.051,
              vary(c),
              [-sin(f), 0.1, cos(f)],
              0.171,
            )
          if (ripe)
            stick(end, a(end, [0.094 * cos(f), 0.185, 0.086 * sin(f)]), 0.037, vary('cea63f'), 0.018, 5)
        }
      },
      2.7,
      [x, y, z],
    )
  }
  function water(x, z, w, b) {
    let old = g
    use(lake)
    lake.flex = (p) => [Math.max(0, Math.min(w / 2 - Math.abs(p[0] - x), b / 2 - Math.abs(p[2] - z))), 0]
    const n = Math.ceil(w / 0.2),
      l = Math.ceil(b / 0.2)
    const pt = (i, j) => [x + w * (i / n - 0.5), 0.038, z + b * (j / l - 0.5)]
    for (let i = 0; i < n; i++)
      for (let j = 0; j < l; j++) quad(pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j), pt(i, j), '73af9d')
    use(old)
  }
  function lotus(x, z, b = 0.33, bud = false) {
    let Y = r(0.072, 0.113),
      tip = [x, Y, z]
    motion(
      tip,
      b,
      () => {
        const p = (j) => [x + cos(j * 0.49) * b, Y + 0.069 + sin(j * 3) * 0.026, z + sin(j * 0.49) * b]
        for (let i = 0; i < 12; i++)
          tri(tip, p(i + 1), p(i), pick(['487c53', '6d994a', '65994c']), 'a0b75f')
        if (bud) {
          let top = a(tip, [0.078, 0.41, 0.127])
          stick(tip, top, 0.014, '55722c', 0.01, 5)
          for (let i = 0; i < 15; i++) {
            let f = i * 2.4,
              w = i < 9 ? 0.157 : 0.089
            leaf(
              top,
              a(top, [w * cos(f), i < 9 ? 0.091 : 0.188, w * sin(f)]),
              0.068,
              pick(['ee9b9b', 'f8b4ae', 'f4dbc1']),
              [-sin(f), 0, cos(f)],
              0.012,
            )
          }
        }
      },
      0.41,
      [x, 0.031, z],
    )
  }
  function boat(x, z, w = 3.12, rot = 0, mode = 0, range = 0.65, phase = 0.4, city = 'jiangnan') {
    const old = g,
      k = groups.filter((o) => o.boat).length
    const hull = begin('Ferry_' + k)
    hull.boat = {
      x,
      z,
      w,
      rot,
      mode,
      range,
      phase,
      city,
      rate: 0.363 + 0.103 * (k % 2) + 0.054 * sin(x),
    }
    ferry = hull
    const beam = Math.min(1, w / 3.26)
    at(x, 0.022, z, rot, () => {
      const pt = (t, sign, h) => [
        w * (t - 0.5),
        -0.037 + 0.206 * Math.abs(t * 2 - 1) ** 3 + h,
        sign * beam * (0.052 + 0.317 * Math.max(0, sin(t * PI)) ** 0.65 + 0.562 * h),
      ]
      for (let i = 0; i < 22; i++) {
        let u = i / 22,
          t = (i + 1) / 22
        for (let side of [-1, 1]) {
          for (let p = 0; p < 4; p++) {
            const lo = p * 0.077,
              hi = lo + 0.078
            quad(
              pt(u, side, lo),
              pt(u, side, hi),
              pt(t, side, hi),
              pt(t, side, lo),
              tint(['382821', '553729', '693e2c', '94633e'][p], 1 + 0.048 * cos(i * 3)),
            )
            stick(pt(u, side, lo), pt(t, side, lo), 0.009, '372c22', 0.009, 4)
          }
          stick(pt(u, side, 0.311), pt(t, side, 0.311), 0.029, 'c09a61', 0.028, 6)
          if (i % 3 === 0) stick(pt(u, side, 0.266), pt(u, side, 0.238), 0.019, '43291b', 0.021, 5)
        }
        quad(pt(u, 1, 0.172), pt(t, 1, 0.172), pt(t, -1, 0.172), pt(u, -1, 0.172), vary(oak))
      }
      for (let i of [-1, 1]) {
        D(i * w * 0.327, 0.278, 0, 0.142, 0.047, 0.803 * beam, 'b18a55')
        D(i * w * 0.498, 0.211, 0, 0.021, 0.268, 0.221 * beam, brown)
        rod([i * w * 0.401, 0.274, 0], [i * w * 0.401, 0.465, 0], 0.039, brown)
      }
      rod([w * 0.207, 0.455, -0.16 * beam], [w * 0.513, 0.051, 0.685 * beam], 0.018, oak)
      D(w * 0.51, 0.033, 0.68 * beam, 0.132, 0.023, 0.087, oak)
      if (mode === 0) {
        // Split bamboo ribs, bound seams and ebony woven reed mats.
        for (let k = 0; k < 3; k++) {
          const p = (i, u, pad = 0) => [
            w * (-0.256 + (k + i) * 0.155),
            0.29 + (0.467 * beam + pad) * sin(PI * u),
            (0.523 * beam + pad) * cos(PI * u),
          ]
          for (let j = 0; j < 22; j++) {
            quad(
              p(0, j / 22),
              p(0, (j + 1) / 22),
              p(1, (j + 1) / 22),
              p(1, j / 22),
              vary('252929', 0.28),
            )
            stick(p(0, j / 22), p(1, j / 22), 0.006, j % 3 ? '353630' : '595445', 0.006, 4)
          }
          arc((t) => p(0, t, 0.014), 18, 0.022, 'b79457')
          arc((t) => p(1, t, 0.012), 18, 0.014, 'd0b37a')
          arc((t) => p(0.5, t, 0.012), 18, 0.007, '7f704c')
          for (let side of [0, 1]) stick(p(0, side), p(1, side), 0.025, '9b5c35')
        }
        // Crimson tassel, coils of rope and a little tea jar on the bow.
        const A = [w * 0.182, 0.562, beam * 0.369]
        stick(A, a(A, [0, -0.145, 0]), 0.014, 'a14126')
        stick(a(A, [0, -0.142, 0]), a(A, [0, -0.228, 0]), 0.033, 'c54427', 0.045)
        for (let j = 0; j < 3; j++)
          arc(
            (t) => [w * 0.331 + 0.098 * cos(t * T), 0.339 + j * 0.018, 0.12 * beam + 0.084 * sin(t * T)],
            14,
            0.012,
            'd7ae66',
          )
        L(
          -w * 0.335,
          0.307,
          0.13 * beam,
          [
            [0, 0.049],
            [0.097, 0.078],
            [0.112, 0.041],
            [0.151, 0.052],
            [0.152, 0, 'b34023'],
          ],
          '6c4632',
          9,
        )
      }
      if (mode === 1)
        for (let i = 0; i < 4; i++)
          basket((i - 1.5) * w * 0.158, 0.19, 0, 0.218 * beam, i % 2 ? 'a1703a' : 'c0a164')
      if (mode === 2) {
        pavilion(0, 0.21, 0, 1.85, 0.796, 0.814, red)
        roof(0, 1.02, 0, 2.19, 1.18, 0.374, 0.67, 0.133)
      }
    })
    ferry = null
    use(old)
  }
  function quay(x, z, w, d, y = 0.54) {
    pave(x, z, w, d, y, 0, 'a59e89')
    const n = Math.ceil(w / 0.62)
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < n; i++)
        S(
          x + w * ((i + 0.5) / n - 0.5),
          (j * (y - 0.107)) / 3,
          z + d * 0.5,
          w / n - 0.013,
          (y - 0.107) / 3 - 0.01,
          0.068,
          vary('7c8076', 0.32),
        )
    for (let i = 0; i < n; i += 3)
      turf(x + w * ((i + 0.5) / n - 0.5), z + d * 0.5 + 0.061, r(0.18, 0.52), 0.068)
  }
  function bridge(x, z, w = 5.6, depth = 1.22) {
    at(x, 0, z, 0, () => {
      const n = 32
      const road = (t) => 0.504 + 1.37 * sin(t * PI)
      const F = (t, side, dy = 0) => [w * (t - 0.5), road(t) + dy, depth * 0.5 * side]
      const A = (t, side) => [-w * 0.387 * cos(t * PI), 0.037 + 1.461 * sin(t * PI), depth * 0.5 * side]
      for (let i = 0; i < n; i++) {
        let t = i / n,
          u = (i + 1) / n
        use(stone)
        quad(F(t, -1), F(t, 1), F(u, 1), F(u, -1), vary('ada89a'))
        quad(A(t, -1), A(u, -1), A(u, 1), A(t, 1), '736e61')
        for (let f of [-1, 1]) {
          use(stone)
          quad(A(t, f), F(t, f), F(u, f), A(u, f), vary('a7a38d', 0.146))
          const edging = (v, h) =>
            a(A(v, f), [-0.13 * h * cos(v * PI), 0.171 * h * sin(v * PI), f * 0.03])
          use(stone)
          const seam = (t, k) => a(edging(t, k), [0, 0, 0.008 * f])
          quad(seam(t, 0), seam(t, 1), seam(u, 1), seam(u, 0), vary('89877c', 0.27))
          stick(seam(u, 0), seam(u, 1), 0.009, '3f4539', 0.01, 4)
          stick(seam(t, 1), seam(u, 1), 0.013, '54564c', 0.014, 5)
          const top = (t, b) => a(F(t, f, b), [0, 0, 0.006 * f])
          for (let delta of [0.043, 0.313])
            stick(top(t, delta), top(u, delta), 0.015, '676456', 0.014, 5)
          if (i % 2 === 0) stick(top(t, 0.041), top(t, 0.31), 0.01, '696956', 0.011, 4)
          quad(F(t, f, 0.032), F(t, f, 0.314), F(u, f, 0.314), F(u, f, 0.032), vary('b9b499'))
          rod(F(t, f, 0.349), F(u, f, 0.349), 0.072, 'c9c0a8', 0.072, 7)
          if (i % 4 === 0 || i === 31) {
            const p = F(i === 31 ? 1 : t, f)
            S(p[0], p[1] - 0.094, p[2], 0.159, 0.58, 0.152, 'afa68d')
            orb(p[0], p[1] + 0.457, p[2], 0.094, 'c1b99e')
          }
        }
      }
      for (let f of [-1, 1]) S(f * w * 0.441, 0, 0, w * 0.123, 0.553, depth, '858576')
    })
  }
  function dock(x, z, w, d, h = 0.53) {
    const n = Math.ceil(w / 0.234)
    for (let i = 0; i < n; i++)
      W(x + w * ((i + 0.5) / n - 0.5), h - 0.084, z, w / n - 0.008, 0.084, d, vary(oak))
    for (let f of [-1, 1])
      for (let k of [-1, 1])
        rod(
          [x + w * 0.46 * f, 0, z + k * d * 0.438],
          [x + w * 0.46 * f, h + 0.14, z + k * d * 0.438],
          0.071,
          brown,
        )
  }
  function fins(x, y, z, w, h, n, c = brown) {
    for (let i = 0; i < n; i++) D(x + w * ((i + 0.5) / n - 0.5), y, z, w / n - 0.013, h, 0.074, vary(c))
  }
  function pennant(x, y, z, w, h, c = red) {
    rod([x - w * 0.68, y, z], [x + w * 0.68, y, z], 0.029, oak)
    for (let i of [-1, 0, 1]) fabric(x + (i * w) / 3, y, z, w * 0.319, h, c)
  }
  const lake = begin('Pond')
  if (id !== 0) {
    use(floor)
    quad([-70, -0.012, 70], [70, -0.012, 70], [70, -0.012, -70], [-70, -0.012, -70], 'fff2df')
  }
  // Jiangnan building kit. The stepped firewalls extend past each gable.
  function hall(x, z, w = 4, d = 2.66, floors = 1, stair = false, c = salt, y = 0.54) {
    const h = 2.164 * floors
    wallbox(x, y, z, w, h, d, c, 0.936)
    for (let j = 0; j < floors; j++) {
      const Y = y + j * 2.164,
        Z = z + d / 2
      for (let i of [-1, 1]) W(x, Y + 1.966, z + (i * d) / 2, w + 0.15, 0.183, 0.169)
      const count = Math.round(w / 1.32)
      for (let i = 0; i < count; i++) {
        const X = x + w * ((i + 0.5) / count - 0.5)
        if (!j && i === Math.floor(count / 2)) {
          fins(X, Y, Z + 0.06, (w / count) * 0.83, 1.934, 10)
          for (let side of [-1, 1]) {
            const cx = X + ((side * w) / count) * 0.202
            win(cx, Y + 0.933, Z + 0.107, (w / count) * 0.31, 0.872, 0, '492e1f', 'b6915c')
            D(cx, Y + 0.105, Z + 0.096, (w / count) * 0.32, 0.573, 0.031, '674431')
            for (let y of [0.074, 0.678, 0.892, 1.764])
              D(cx, Y + y, Z + 0.14, (w / count) * 0.365, 0.046, 0.039, '432b22')
          }
          for (let f of [-1, 1]) orb(X + 0.086 * f, Y + 0.915, Z + 0.129, 0.034, gold)
        } else win(X, Y + 0.42, Z + 0.04, (w / count) * 0.79, 1.362)
        W(X - w / count / 2, Y, Z + 0.08, 0.111, 2.12, 0.156, brown)
      }
      W(x + w * 0.5, Y, Z + 0.08, 0.106, 2.064, 0.161, brown)
      for (let side of [-1, 1])
        at(x + (side * w) / 2, Y, z, (side * PI) / 2, () => win(0, 0.73, 0.022, d * 0.383, 0.876))
      at(x, Y, z - d / 2, PI, () => win(0, 0.642, 0, w * 0.56, 1.062))
      if (j) {
        W(x, Y - 0.06, Z + 0.36, w + 0.21, 0.121, 0.826, oak)
        rail(x, Y + 0.06, Z + 0.73, w + 0.16)
        roof(x, Y - 0.27, Z + 0.53, w + 0.39, 1.313, 0.31, 1, 0.047)
      }
    }
    roof(x, y + h, z, w + (stair ? 0.067 : 0.71), d + 1.013, 1.126, 1, 0.144)
    for (let side of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const G = (side * w) / 2 + x,
          zz = z + ((j - 2.5) * d) / 6
        S(G, y + 0.08, zz, 0.057, 0.142, d / 6 - 0.01, vary('847968'))
        if (j < 3) S(G, y + 0.233, zz, 0.057, 0.126, d / 6 - 0.011, vary('beb099'))
      }
    }
    if (stair)
      for (let side of [-1, 1])
        for (let j = -2; j <= 2; j++) {
          const X = x + side * w * 0.5,
            Z = z + (j * d) / 5
          const h0 = y + h + 1.616 - 0.407 * Math.abs(j)
          B(X, y + h - 0.09, Z, 0.195, h0 - y - h + 0.09, d / 5 + 0.01, c)
          S(X, h0, Z, 0.254, 0.104, d / 5 + 0.12, ink)
          for (let i = -2; i <= 2; i++)
            rod(
              [X - 0.16, h0 + 0.117, Z + (i * d) / 25],
              [X + 0.155, h0 + 0.117, Z + (i * d) / 25],
              0.049,
              ink,
            )
        }
  }
  function stand(x, y, z, w, d, c = '763d2a') {
    W(x, y + 0.612, z, w, 0.085, d, c)
    for (let f of [-1, 1])
      for (let k of [-1, 1]) W(x + f * w * 0.415, y, z + k * d * 0.426, 0.074, 0.636, 0.079, c)
  }
  function drum(x, y, z, b = 0.41, c = red) {
    L(
      x,
      y,
      z,
      [
        [0, b * 0.83],
        [b * 0.1, b * 0.92, 'eac683'],
        [b * 0.63, b],
        [b * 1.31, b * 0.94],
        [b * 1.4, b * 0.93, gold],
        [b * 1.4, 0, 'e2bf8e'],
      ],
      c,
      20,
    )
    for (let j = 0; j < 11; j++)
      orb(x + b * 0.92 * cos((j * T) / 11), y + b * 1.176, z + b * 0.92 * sin((j * T) / 11), 0.027, gold)
  }
  function millet(x, y, z, b = 0.26) {
    L(
      x,
      y,
      z,
      [
        [0, b * 0.73],
        [0.19 * b, b],
        [b * 1.23, b * 0.964],
        [b * 1.5, b * 0.688],
        [b * 1.58, b * 0.76, '805638'],
        [b * 1.762, b * 0.69],
        [b * 1.73, 0, 'e6bd79'],
      ],
      'b28b51',
      11,
    )
  }
  function moon(x, y, z, w = 5, h = 2.68) {
    const R = 1.135
    for (let side of [-1, 1]) {
      B(x + side * (w / 4 + R / 2), y, z, w * 0.5 - R, h, 0.23, ivory)
      win(x + side * (w * 0.25 + R * 0.47), y + 1.065, z + 0.124, 0.715, 0.633, 0, ink, '738574')
    }
    use(wall)
    for (let i = 0; i < 48; i++) {
      const t = (i * T) / 48,
        v = ((i + 1) * T) / 48
      const ring = (u, f, b = 0) => [
        x + cos(u) * (R + b),
        y + R + 0.041 + sin(u) * (R + b),
        z + f * 0.115,
      ]
      const edge = (u, f) => [x + cos(u) * R, y + (i < 24 ? h : 0), z + f * 0.115]
      for (let f of [-1, 1]) {
        quad(edge(t, f), edge(v, f), ring(v, f), ring(t, f), ivory)
        quad(ring(t, 1.1), ring(v, 1.1), ring(v, 1.1, 0.125), ring(t, 1.1, 0.125), vary('676b68'))
      }
      quad(ring(t, -1), ring(v, -1), ring(v, 1), ring(t, 1), '666659')
    }
    roof(x, y + h, z, w + 0.41, 0.821, 0.311, 1, 0.092)
  }
  function fan(x, y, z, w, h, c) {
    for (let i of [-1, 1]) rod([x + w * i * 0.5, y, z], [x + w * i * 0.5, y + h + 0.092, z], 0.055, tung)
    rod([x - w * 0.54, y + h, z], [x + w * 0.54, y + h, z], 0.047, tung)
    for (let i = 0; i < 4; i++)
      fabric(
        x + w * ((i + 0.5) / 4 - 0.5),
        y + h,
        z,
        w * 0.216,
        h * r(0.665, 0.91),
        i % 2 ? c : tint(c, 0.75),
        1,
      )
  }
  function steps(x, y, z, n, w) {
    for (let i = 0; i < n; i++) S(x, 0, z + i * 0.231, w, y * (1 - i / n), 0.248, vary(grey, 0.14))
  }
  switch (id) {
    default:
      throw new RangeError('Unknown view ' + id)
    case 20: {
      // Flower stalls on opposite banks, a free-standing arch and a little black skiff.
      water(0, 0, 6.1, 8.09)
      quay(-3.737, 0, 2.795, 7.44)
      quay(3.397, -0.23, 2.08, 5.56)
      bridge(0.0, 0.649, 5.65, 1.395)
      at(-3.662, 0.0, -1.477, PI * 0.5, () => hall(0, 0, 3.476, 1.89, 1, true))
      roof(-3.753, 2.238, 2.165, 2.405, 1.86, 0.76, 0.48, 0.186)
      stand(-3.886, 0.54, 2.267, 1.82, 0.739)
      for (let i of [-1, 1])
        for (let j of [-1, 1])
          rod(
            [-3.748 + i * 0.946, 0.539, 2.156 + j * 0.713],
            [-3.748 + i * 0.946, 2.311, 2.156 + j * 0.713],
            0.063,
          )
      for (let i = 0; i < 11; i++)
        bouquet(
          -4.727 + (i % 5) * 0.431,
          i < 5 ? 1.237 : 0.54,
          2.32 + Math.floor(i / 5) * 0.49,
          ['da7687', 'f0cc72', 'ed9779', 'c55954', 'f7e5bf'][i % 5],
          r(0.135, 0.218),
        )
      tree(3.52, 0.54, -1.67, 4.52, jade, '', true)
      tree(-4.876, 0.54, -3.471, 3.492, tea, 'edac9c')
      boat(-0.727, 0.0, 3.07, -PI * 0.5, 0, 2.24, 1.392)
      boat(0.698, -1.47, 2.55, PI * 0.5, 0, 0.997, 0.47)
      for (let i = 0; i < 12; i++) lotus(r(1.682, 2.144), r(-3.7, -1.13), r(0.13, 0.37), i % 4 === 0)
      for (let i = 0; i < 5; i++) rock(2.476 + i * 0.331, 0.524, 1.857, r(0.154, 0.271), r(0.24, 0.418))
      bouquet(3.984, 0.54, 0.928, 'e9b057', 0.309)
      steps(3.203, 0.54, 2.657, 4, 1.345)
      break
    }
    case 21: {
      water(0, 0.466, 8.16, 8.251)
      boat(-0.457, 3.755, 2.812, 0.048, 0, 1.736, 0.22)
      quay(-2.844, -1.009, 2.636, 5.236)
      dock(0.49, -1.26, 3.457, 3.357)
      pavilion(0.49, 0.53, -1.26, 2.72, 2.575, 2.337, '86462a')
      rail(0.49, 0.563, -2.577, 2.762)
      at(1.824, 0, -1.209, PI / 2, () => rail(0, 0.558, 0, 2.556))
      roof(0.49, 2.843, -1.26, 4.211, 4.04, 1.571, 0, 0.427)
      stand(0.46, 0.53, -1.079, 1.024, 0.62)
      bowl(0.451, 1.234, -1, 0.179, glaze)
      dock(-1.349, -1.16, 1.28, 1.021)
      dock(0.458, 1.342, 1.06, 2.508)
      dock(2.034, 2.661, 4.165, 0.92)
      rail(2.098, 0.549, 3.061, 4.06)
      tree(-2.901, 0.54, -0.74, 4.437, jade, '', true)
      at(-0.035, 0.53, 1.184, PI / 2, () => rail(0, 0, 0, 1.834, 0.478))
      at(0.943, 0.53, 1.184, PI / 2, () => rail(0, 0, 0, 1.834, 0.478))
      for (let x of [-0.369, 1.229]) bouquet(x, 0.533, 0.146, 'e3a4a6', 0.194)
      for (let i = 0; i < 53; i++) {
        const x = i < 24 ? r(-3.56, -0.34) : r(1.234, 3.87),
          z = i < 24 ? r(1.6, 3.371) : r(-2.843, 1.94)
        if (x > 1 && x < 2.361 && z < 0.55) continue
        lotus(x, z, r(0.139, 0.359), i % 3 === 1)
      }
      for (let j = 0; j < 9; j++)
        rock(-2.263 + 0.43 * cos(j), 0.364, 1.36 + sin(j) * 0.61, r(0.213, 0.57), r(0.48, 1.57))
      break
    }
    case 22: {
      water(0, 2.14, 7.61, 3.587)
      quay(0, -1.421, 7.251, 4.301)
      hall(-1.207, -1.47, 3.768, 2.611, 2, true)
      hall(1.845, -1.93, 2.24, 2.34, 1, true, 'dfd2b8')
      pennant(-1.15, 2.394, 0.267, 1.146, 0.55, '9e3a29')
      dock(1.703, 1.186, 2.628, 1.237)
      for (let i = 0; i < 8; i++) {
        const x = 0.929 + (i % 4) * 0.489,
          z = 0.371 + Math.floor(i / 4) * 0.533
        pot(x, 0.54, z, 0.231, '54392b', 0.556)
        D(x, 1.065, z, 0.252, 0.05, 0.258, red)
      }
      tree(3.268, 0.54, -0.212, 3.503, tea, 'eea081')
      steps(-2.159, 0.54, 0.83, 4, 1.86)
      boat(-1.491, 2.105, 3.401, 0.028, 0, 0.476, 0.574)
      boat(1.913, 3.162, 2.193, 0.027, 0, 0.65, 0.806)
      break
    }
    case 23: {
      alley(7.31, 6.27)
      hall(-0.15, -1.721, 5.763, 2.225, 1, true, salt, 0.23)
      fan(-0.776, 0.23, 0.264, 4.27, 2.927, '335a79')
      fan(0.409, 0.23, 1.575, 4.631, 2.286, '496c94')
      tree(-3.258, 0.23, 1.196, 3.344, tea)
      for (let j = 0; j < 3; j++)
        L(
          -1.823 + j * 1.248,
          0.23,
          2.716,
          [
            [0, 0.35],
            [0.466, 0.487],
            [0.54, 0.476, oak],
            [0.52, 0.429],
            [0.448, 0.398, ink],
            [0.449, 0, '1e4969'],
          ],
          brown,
          22,
        )
      at(2.907, 0.23, 0.602, PI / 2, () => fan(0, 0, 0, 2.934, 2.021, 'c0bba2'))
      break
    }
    case 24: {
      water(0, 1.815, 7.685, 3.707)
      quay(0, -1.716, 7.401, 3.457)
      hall(-1.381, -1.47, 3.665, 2.423, 1, true)
      W(1.584, 1.32, -0.057, 3.931, 0.203, 0.954)
      wheel(1.572, 1.427, 0.626, 1.429)
      roof(1.654, 3.313, -1.182, 3.202, 3.034, 1.183, 1, 0.149)
      rod([1.572, 1.427, -0.68], [1.572, 1.427, 0.721], 0.113, brown)
      for (let i of [-1, 1]) rod([1.572, 0.17, -0.261 + i * 0.321], [1.572, 1.427, -0.261], 0.091, brown)
      pavilion(1.55, 0.54, -1.367, 2.947, 2.517, 2.829)
      dock(-1.779, 0.825, 2.541, 1.881)
      stand(-1.74, 0.53, 0.734, 1.838, 0.711)
      for (let i = 0; i < 7; i++)
        L(
          -2.389 + 0.207 * i,
          1.229,
          0.736,
          [
            [0, 0.106],
            [0.092, 0.071],
            [0.32, 0.071],
            [0.33, 0.1],
            [0.357, 0],
          ],
          i % 2 ? 'e7c18b' : 'e6dfbf',
        )
      tree(3.24, 0.54, -2.49, 4.32, tea)
      boat(-1.953, 2.639, 2.62, 0.017, 1, 0.449, 2.75)
      boat(1.017, 2.248, 2.062, -0.141, 0, 0.48, 2.89)
      for (let k = 0; k < 5; k++) patch(3.154, 0.046, 1.357 + k * 0.447, 0.27, 0.574)
      break
    }
    case 25: {
      water(0, 2.422, 8.262, 3.113)
      quay(0, -1.1, 7.84, 4.447)
      pavilion(-0.406, 0.54, -0.958, 4.915, 3.047, 3.039, red)
      roof(-0.406, 3.582, -0.958, 6.358, 4.263, 1.872, 0.53, 0.412)
      roof(-0.406, 2.952, -0.958, 6.852, 4.686, 0.792, 0.62, 0.252)
      for (let i = -7; i <= 7; i++)
        D(-0.406 + 0.353 * i, 2.78, 1.14, 0.133, 0.155, 0.221, i % 2 ? 'a74927' : 'd9a048')
      W(-0.406, 2.736, 1.04, 5.746, 0.099, 0.173, red)
      wallbox(-0.406, 0.541, -2.382, 4.9, 2.79, 0.2, red)
      for (let j = -2; j <= 2; j++) win(-0.406 + j * 0.949, 1.183, -2.2, 0.817, 1.85, 0, 'bb8c4e', red)
      for (let i of [-1, 1]) {
        const x = -0.406 + i * 2.035
        fabric(x, 2.875, 0.54, 0.764, 2.268, 'ae2b21', 1)
        rail(x, 0.54, 0.862, 1.343, 0.596, red)
        drum(x - i * 0.431, 0.55, -0.39, 0.435)
      }
      S(-0.38, 0.514, 0.774, 2.418, 0.053, 0.682, 'ab3020')
      tree(3.432, 0.54, -1.389, 3.891, maple)
      boat(1.674, 2.117, 3.454, 0.012, 2, 0.48, -0.217)
      boat(-1.883, 3.049, 2.668, -0.031, 0, 0.759, 1.773)
      break
    }
    case 26: {
      water(0, 0.0, 7.275, 6.578)
      quay(0, -1.847, 7.232, 3.298)
      moon(-0.234, 0.534, -0.548, 6.139)
      dock(-0.246, 0.448, 1.802, 1.612, 0.54)
      pave(0.05, 2.253, 7.151, 2.236, 0.404)
      steps(-0.24, 0.523, 1.32, 2, 1.497)
      tree(-2.874, 0.54, -1.89, 4.332, maple)
      tree(2.746, 0.54, -2.43, 3.535, tea, 'ffdfc2')
      for (let i = 0; i < 9; i++)
        rock(
          2.433 + 0.593 * cos(i * 2.4),
          0.105,
          0.614 + 0.551 * sin(i * 2.4),
          0.469,
          i === 1 ? 2.106 : r(0.432, 1.468),
        )
      for (let f of [-1, 1])
        for (let j = 0; j < 8; j++)
          bouquet(
            f * (1.219 + (j % 4) * 0.596),
            0.408,
            1.804 + 0.707 * Math.floor(j / 4),
            pick(['df6961', 'ca5263', 'efb29b', 'eee0b6']),
            r(0.185, 0.29),
          )
      for (let i = 0; i < 6; i++) lotus(-2.063 + r(-1, 0.8), r(0.18, 1.11), 0.24, i % 2)
      break
    }
    case 27: {
      water(0, 2.068, 8.022, 3.724)
      quay(0, -1.511, 7.669, 4.087)
      hall(-1.598, -1.641, 3.693, 2.409, 2, false, 'e1cd9e')
      pavilion(1.799, 0.54, -1.29, 2.563, 2.211, 2.61)
      roof(1.798, 3.08, -1.309, 3.392, 3.01, 1.058, 0.58, 0.231)
      dock(1.591, 1.094, 3.53, 1.441)
      for (let i = 0; i < 23; i++)
        millet(
          0.864 + (i % 5) * 0.524,
          0.552 + Math.floor(i / 15) * 0.399,
          -0.217 + 0.515 * (Math.floor(i / 5) % 3),
          0.257,
        )
      for (let f of [-1, 1]) W(-1.497 + f * 0.916, 0.54, 0.621, 0.085, 2.819, 0.091)
      W(-1.53, 3.206, 0.62, 2.328, 0.132, 0.121)
      rod([-1.37, 3.291, 0.62], [-1.37, 0.913, 0.62], 0.022, oak)
      basket(-1.37, 0.825, 0.621, 0.46)
      tree(-3.352, 0.54, 0.0, 3.506, jade)
      boat(-1.571, 2.718, 3.44, 0.052, 1, 0.504, 0.371)
      boat(2.255, 2.884, 2.237, 0.11, 0, 0.402, 0.927)
      break
    }
    case 28: {
      alley(7.356, 5.534)
      at(-1.028, 0.23, -0.542, 0, () => {
        for (let k = 0; k < 6; k++) {
          const z = 2.2 - k * 0.831
          S(0, 0, z, 2.78, 0.406 + 0.313 * k, 0.888, '985a39')
          L(
            0,
            0.327 + k * 0.313,
            z,
            [
              [0, 1.36],
              [0.466, 1.29],
              [0.912, 1.123],
              [1.248, 0.694],
              [1.351, 0],
            ],
            vary('ac623f'),
            23,
          )
        }
        L(
          0,
          2.471,
          -1.779,
          [
            [0, 0.51],
            [2.571, 0.363],
            [2.63, 0.405, '905537'],
            [2.83, 0.402],
            [2.84, 0.32],
            [2.61, 0.32, ink],
          ],
          'a65d3e',
        )
        for (let i = 0; i < 15; i++)
          D(0, 2.612 + i * 0.183, -1.778, 0.806 - i * 0.012, 0.035, 0.804 - i * 0.012, '81472c')
        rod([0, 0.378, 3.0], [0, 0.378, 3.491], 0.641, '3c2924', 0.596, 22)
        for (let i = 0; i < 9; i++)
          orb(r(-0.34, 0.34), 0.121, 3.52, 0.106, pick(['f89034', 'd94d16']), r(0.114, 0.275))
      })
      pavilion(1.96, 0.23, -0.764, 2.376, 2.553, 2.213)
      roof(1.969, 2.491, -0.764, 3.154, 3.423, 0.855, 1, 0.108)
      for (let j = 0; j < 3; j++) {
        W(2.01, 0.61 + j * 0.612, -0.221, 2.214, 0.066, 0.619)
        for (let k = 0; k < 5; k++)
          pot(
            1.108 + k * 0.456,
            0.676 + j * 0.612,
            -0.202,
            r(0.151, 0.219),
            pick(['6fa49a', '9aada1', '497c74']),
          )
      }
      tree(-3.373, 0.23, -0.521, 3.858, jade)
      jars(1.363, 0.235, 1.547, 6, 0.327, '719b86')
      break
    }
    case 29: {
      water(0, 0, 8.469, 7.337)
      quay(-1.813, -1.743, 4.019, 3.285)
      hall(-1.814, -1.66, 3.001, 1.921, 1, false, 'dacfaf')
      tree(-3.478, 0.54, -0.234, 3.646, jade, '', true)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++) {
          if (i < 2 && j < 2) continue
          const x = -3.12 + i * 2.087,
            z = -2.409 + j * 2.425
          for (let f of [-1, 1]) {
            S(x + 0.927 * f, 0, z, 0.102, 0.137, 2.31, '7c8042')
            S(x, 0, z + f * 1.11, 1.864, 0.139, 0.126, '8c8950')
          }
          for (let k = 0; k < 3; k++)
            for (let l = 0; l < 4; l++)
              patch(
                x + (k - 1) * 0.553,
                0.046,
                z + (l - 1.5) * 0.499,
                0.215,
                r(0.534, 0.787),
                pick(['a69e37', 'b7a23b', 'aeb14f']),
                14,
              )
        }
      dock(-1.517, 0.58, 1.23, 1.53)
      basket(-1.31, 0.53, 0.634, 0.361)
      break
    }
  }
  // Soft contact under the banks, stems and piers, computed from the assembled geometry.
  if (lake.p.length) {
    const radius = 72
    const stride = radius * 2,
      field = new Float32Array(stride * stride)
    for (const o of groups) {
      if (o === lake || o === floor || o.boat) continue
      for (let i = 0; i < o.p.length; i += 3) {
        const h = o.p[i + 1]
        if (h > 2.7) continue
        const x = Math.round(o.p[i] * 12 + radius),
          z = Math.round(o.p[i + 2] * 12 + radius)
        const w = h < 0.05 ? 0.84 : 0.55 * Math.exp(-h * 0.86)
        for (let u = -4; u <= 4; u++)
          for (let v = -4; v <= 4; v++) {
            if (z + v < 0 || x + u < 0 || z + v >= stride || x + u >= stride) continue
            let at = (z + v) * stride + x + u
            field[at] = Math.max(field[at], w * (1 - (u * u + v * v) / 21))
          }
      }
    }
    for (let i = 0; i < lake.p.length; i += 3) {
      let x = Math.round(lake.p[i] * 12 + radius),
        z = Math.round(lake.p[i + 2] * 12 + radius)
      lake.uv[(2 * i) / 3 + 1] = field[z * stride + x] || 0
    }
  }
  skylight(groups)
  return groups.filter((g) => g.idx.length)
}
