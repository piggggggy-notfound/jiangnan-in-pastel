// World coordinates in metres. X is the ridge direction, Y is up, +Z faces the lane.
export function teaHouse() {
  let state = 30983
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
  function use(h) {
    g = h
  }
  function v(p, n, c) {
    const i = g.p.length / 3
    if (g.flex) g.uv.push(...g.flex(p))
    g.p.push(...p)
    g.n.push(...n)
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
  use(floor)
  quad([-80, 0, 80], [80, 0, 80], [80, 0, -80], [-80, 0, -80], 'f5efde')
  use(stone)
  // Plinth and hand-set stone paving
  box(0, 0.205, 0.46, 5.55, 0.4, 5.89, '645e54')
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 9; j++)
      block(
        (i - 4) * 0.61,
        0.33,
        -2.18 + j * 0.655,
        0.608,
        0.105,
        0.65,
        m(vary(pick(rocks), 0.09), hue('918979'), 0.64),
        0.014,
      )
  for (let side of [-1, 1]) {
    for (let j = 0; j < 8; j++)
      block(side * 2.702, 0.017, -2.12 + j * 0.74, 0.235, 0.41, 0.732, vary(pick(rocks)), 0.035)
    for (let j = 0; j < 9; j++)
      block(
        (j - 4) * 0.609,
        0.016,
        side > 0 ? 3.405 : -2.47,
        0.602,
        0.412,
        0.226,
        vary(pick(rocks)),
        0.028,
      )
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++)
      block(
        (i - 1) * 0.85,
        0.003,
        4.154 - 0.32 * j,
        0.842,
        0.125 + 0.117 * j,
        0.413,
        vary('939393'),
        0.032,
      )
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < (j === 3 ? 3 : 5); i++) {
      block(
        (i - (j === 3 ? 1 : 2)) * 0.74 + r(-0.05, 0.05),
        0.004,
        4.58 + 0.41 * j - Math.abs(i - 2) * 0.05,
        r(0.57, 0.73),
        r(0.021, 0.05),
        0.385,
        vary(pick(rocks)),
        r(0.038, 0.085),
        r(-0.1, 0.1),
      )
    }
  // End walls are closed double-skin masonry. One extends under the tea awning.
  use(wall)
  for (const side of [-1, 1]) {
    const x = side * 2.625
    box(x, 3.023, -0.205, 0.2, 5.26, 4.39, pl)
    box(x, 1.572, 2.63, 0.2, 2.32, 1.3, pl)
    for (let u of [-1, 1]) {
      const fx = x + u * 0.1
      tri([fx, 5.63, -2.4], [fx, 5.63, 1.99], [fx, 6.94, -0.18], pl)
      quad([fx, 2.72, 3.28], [fx, 2.72, 1.945], [fx, 3.55, 1.945], [fx, 2.805, 3.28], pl)
    }
    // Cool grey exposed brick islands, lime wash & flaking edges
    use(stone)
    for (let k = 0; k < 2; k++)
      for (let j = 0; j < 17; j++) {
        const z = -2.2 + j * 0.323 + (k % 2) * 0.134
        box(side * 2.728, 0.48 + 0.125 * k, z, 0.023, 0.117, 0.313, vary('88867c'))
      }
    for (const [z0, y0, rows] of [
      [1.89, 2.03, 6],
      [-1.75, 4.21, 4],
      [2.83, 0.72, 3],
      [-0.45, 0.73, 2],
    ]) {
      for (let j = 0; j < rows; j++) {
        const amount = 1 + Math.floor(r(0.5, 2.2) + 1.5 * sin((j / rows) * PI))
        for (let k = 0; k < amount; k++) {
          const z = z0 + (k - 0.5 * amount) * 0.295 + (j % 2) * 0.14 + 0.1 * j
          if (z < -2.3 || z > 3.12 || (z > 1.97 && y0 + j * 0.115 > 2.87)) continue
          box(
            side * 2.729,
            y0 + j * 0.115,
            z,
            0.022,
            0.108,
            0.285,
            vary(pick(['cab899', 'c6b99f', 'e5d3af', 'b4a693']), 0.1),
          )
        }
      }
    }
    use(wall)
  }
  box(0, 3, -2.32, 5.16, 5.25, 0.16, pl)
  box(0, 4.42, 1.76, 5.21, 2.3, 0.22, 'd8c6a7')
  box(0, 1.64, -0.84, 5.2, 2.48, 0.16, '8c6445')
  use(timber)
  for (let j = 0; j < 2; j++) {
    const y = 2.76 + j * 2.73
    box(0, y, -0.15, 5.28, 0.212, 4.365, dark)
    if (j === 0) box(0, 3.604, 2.286, 5.27, 0.123, 0.613, brown)
  }
  for (const x of [-2.535, -0.88, 0.88, 2.535]) {
    stick([x, 0.45, 1.85], [x, 5.66, 1.85], 0.112, brown, 0.105, 12)
    stick([x, 0.44, -2.425], [x, 5.59, -2.425], 0.089, brown, 0.087, 12)
  }
  for (const z of [1.97, 2.23, 2.48]) box(0, 3.64, z, 5.26, 0.083, 0.193, vary(oak))
  for (const x of [-2.57, -1.17, 1.17, 2.57]) {
    use(stone)
    block(x, 0.42, 3.285, 0.312, 0.145, 0.314, '8c887d', 0.032)
    lathe(
      x,
      0.56,
      3.285,
      [
        [0, 0.143],
        [0.046, 0.152],
        [0.114, 0.101],
      ],
      'a19582',
      12,
    )
    use(timber)
    stick([x, 0.66, 3.285], [x, 2.86, 3.285], 0.102, vary('64402e'), 0.084, 12)
    for (let j = 0; j < 3; j++)
      stick(
        [x, 2.485 + j * 0.086, 3.285],
        [x, 2.565 + j * 0.086, 3.285],
        0.102 + j * 0.015,
        tung,
        0.109 + j * 0.015,
        10,
      )
    for (let side of [-1, 1])
      if (Math.abs(x + side * 0.38) < 2.7)
        stick([x, 2.36, 3.285], [x + side * 0.295, 2.72, 3.285], 0.047, middle, 0.07, 6)
  }
  box(0, 2.755, 3.285, 5.54, 0.14, 0.19, brown)
  box(0, 5.33, 1.92, 5.27, 0.135, 0.19, brown)
  box(0, 3.485, 1.93, 5.4, 0.17, 0.18, brown)
  function window(x, y, z, w, h, flip = 1, bright = false) {
    const z1 = z + 0.052 * flip
    use(paper)
    box(x, y, z, w, h, 0.03, bright ? '986644' : '473934')
    use(timber)
    for (let side of [-1, 1]) {
      box(x + (side * w) / 2, y, z1, 0.064, h + 0.12, 0.094, brown)
      box(x, y + (side * h) / 2, z1, w + 0.09, 0.072, 0.115, pine)
    }
    for (let i = -2; i <= 2; i++) box(x + i * w * 0.163, y, z1, 0.022, h, 0.031, middle)
    for (let v of [-0.31, 0.0, 0.31]) box(x, y + v * h, z1, w, 0.028, 0.04, middle)
    for (let v of [-0.245, 0.245]) box(x, y + v * h, z1, w, 0.021, 0.038, tung)
  }
  for (let k = -1; k <= 1; k++) {
    for (let j of [-1, 1]) {
      const x = k * 1.72 + j * 0.365
      window(x, 4.59, 1.9, 0.673, 1.13, 1, j === 1 || k !== 0)
      window(x, 4.55, -2.45, 0.6, 0.88, -1, k === 0)
      box(x, 3.86, 1.944, 0.702, 0.253, 0.098, vary(pick(woods)))
      box(x, 3.86, 2.003, 0.59, 0.171, 0.031, brown)
    }
  }
  // Shop interior, serving counter, shelving and small drawers
  use(timber)
  for (let j = 0; j <= 14; j++) box((j - 7) * 0.342, 1.52, -0.722, 0.331, 2.24, 0.075, vary(pick(woods)))
  for (let x of [-1.87, 1.87]) {
    for (let i = 0; i < 3; i++) window(x + (i - 1) * 0.411, 1.778, 1.527, 0.371, 1.26, 1, i === 1)
    box(x, 0.76, 1.507, 1.35, 0.716, 0.16, pine)
    box(x, 1.083, 1.58, 1.47, 0.092, 0.23, tung)
  }
  box(0, 0.842, 0.195, 2.53, 0.806, 0.608, brown)
  box(0, 1.254, 0.195, 2.66, 0.106, 0.7, oak)
  for (let i = 0; i < 8; i++) box((i - 3.5) * 0.297, 0.85, 0.52, 0.282, 0.68, 0.022, vary(middle))
  for (let j = 0; j < 3; j++) {
    box(0, 1.18 + j * 0.477, -0.53, 2.83, 0.071, 0.34, middle)
    for (let i = 0; i < 8; i++) {
      use(iron)
      lathe(
        (i - 3.5) * 0.338,
        1.217 + j * 0.477,
        -0.49,
        [
          [0, 0.074],
          [0.15, 0.095],
          [0.185, 0.062],
          [0.214, 0.068],
          [0.216, 0],
        ],
        pick(['886143', 'b89e77', '614339', '789389']),
        10,
      )
    }
    use(timber)
  }
  // Return windows, rear door and rain hood
  box(0.2, 1.567, -2.474, 1.78, 2.25, 0.093, dark)
  for (let i = 0; i < 10; i++)
    box((i - 4.5) * 0.164 + 0.2, 1.514, -2.543, 0.154, 2.16, 0.071, vary(middle))
  for (let j = 0; j < 3; j++) box(0.2, 0.65 + 0.84 * j, -2.597, 1.72, 0.096, 0.071, brown)
  for (let x of [-1.79, 1.86]) window(x, 1.811, -2.462, 0.97, 0.97, -1, true)
  for (let i = 0; i < 2; i++) {
    use(stone)
    block(0.2, 0, -3.03 + i * 0.3, 2.12, 0.17 + 0.16 * i, 0.37, '8c8b80')
  }
  use(timber)
  for (let i = 0; i <= 37; i++) {
    let x = (i - 18.5) * 0.135
    box(x, 3.909, 2.492, i % 6 === 0 ? 0.086 : 0.036, 0.529, i % 6 === 0 ? 0.088 : 0.036, vary(oak))
  }
  for (let h of [3.703, 4.046, 4.185]) box(0, h, 2.492, 5.27, h === 4.185 ? 0.077 : 0.048, 0.081, middle)
  for (let x of [-2.53, 2.53]) {
    for (let i = 0; i < 5; i++) box(x, 3.909, 1.97 + i * 0.13, 0.05, 0.56, 0.039, tung)
    box(x, 4.185, 2.21, 0.078, 0.074, 0.62, tung)
  }
  // Pierced frames, old brass pins, thinner half-round trim along the balcony.
  for (let i = 0; i < 7; i++) {
    const x = (i * 6 - 18.5) * 0.135
    box(x, 4.18, 2.49, 0.123, 0.078, 0.124, '855233')
    box(x, 4.241, 2.49, 0.091, 0.051, 0.097, 'ae794b')
    box(x, 3.927, 2.523, 0.091, 0.4, 0.057, '764323')
    use(iron)
    for (let y of [3.786, 4.044]) stick([x, y, 2.548], [x, y, 2.561], 0.017, 'c09453', 0.011, 9, true)
    use(timber)
  }
  for (let y of [3.696, 4.18]) box(0, y, 2.534, 5.254, 0.014, 0.016, 'bc8151')
  for (let x of [-2.57, -1.17, 1.17, 2.57]) {
    for (let side of [-1, 1])
      if (Math.abs(x + side * 0.38) < 2.7) {
        box(x + side * 0.196, 2.578, 3.325, 0.289, 0.078, 0.083, '88522f')
        box(x + side * 0.153, 2.517, 3.325, 0.148, 0.052, 0.074, 'a66b3b')
        box(x + side * 0.307, 2.636, 3.329, 0.126, 0.059, 0.074, 'a66936')
      }
    use(iron)
    for (let y of [0.697, 0.732]) stick([x, y, 3.285], [x, y + 0.015, 3.285], 0.104, '956638', 0.104, 16)
    stick([x, 2.433, 3.355], [x, 2.433, 3.382], 0.022, 'cf9d64', 0.016, 9, true)
    use(timber)
  }
  use(cloth)
  for (let i = 0; i < 4; i++) {
    const x = (i - 2) * 0.486
    for (let j = 0; j < 10; j++) {
      const p = (u, k) => [
        x + 0.469 * u + 0.015 * k,
        2.763 - k * (0.535 + 0.02 * sin(i * 9 + u * 5)),
        3.534 + (0.012 + k * 0.048) * sin(u * 8 + i) - 0.015 * k,
      ]
      quad(
        p(j / 10, 1),
        p((j + 1) / 10, 1),
        p((j + 1) / 10, 0),
        p(j / 10, 0),
        vary(i === 1 ? 'be4627' : 'ac3821', 0.07),
      )
    }
  }
  // Curved tile courses. Each crest runs over a separate shallow concave pan.
  function roof(z0, z1, high, low, half, steps, cols, rise) {
    const dx = (2 * half) / cols
    const f = (x, t, h = 0) => [
      x,
      high +
        (low - high) * t -
        (high - low) * 0.145 * sin(t * PI) +
        rise * Math.pow(Math.abs(x) / half, 6) * (0.55 + 0.45 * t) +
        h,
      z0 + (z1 - z0) * t,
    ]
    use(timber)
    for (let j = 0; j < steps; j++) {
      let u = j / steps,
        vv = (j + 1) / steps
      for (let k = 0; k < 12; k++) {
        let x = half * (k / 6 - 1),
          xx = x + half / 6
        quad(f(x, u, -0.029), f(xx, u, -0.029), f(xx, vv, -0.029), f(x, vv, -0.029), pine)
        g.uv.push(x + 5, u * 3, xx + 5, u * 3, xx + 5, vv * 3, x + 5, vv * 3)
      }
    }
    for (let j = 0; j <= cols; j += 2) {
      const x = -half + dx * j
      arc(
        (t) => f(x, t, -0.078),
        5,
        j === 0 || j === cols ? 0.098 : 0.046,
        j === 0 || j === cols ? dark : middle,
        0.056,
        6,
      )
      stick(f(x, 0.97, -0.08), f(x, 1.005, -0.08), 0.053, '734831', 0.05, 8, true)
    }
    arc((u) => f((2 * u - 1) * half, 1, -0.066), 36, 0.08, brown, 0.08, 8)
    use(tile)
    for (let k = 0; k < cols; k++) {
      const x = k * dx - half,
        cx = x + dx * 0.5
      const color = pick(slates)
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps,
          t1 = (i + 1) / steps
        const c = vary(color, 0.22)
        for (let j = 0; j < 4; j++) {
          let h = j / 4,
            l = (j + 1) / 4
          const tilept = (q, t, h0) => f(x + q * dx, t, 0.013 + h0 + 0.04 * Math.pow(q * 2 - 1, 2))
          quad(tilept(h, t0, 0), tilept(l, t0, 0), tilept(l, t1, 0.016), tilept(h, t1, 0.016), c)
          quad(
            tilept(h, t1, -0.005),
            tilept(l, t1, -0.005),
            tilept(l, t1, 0.016),
            tilept(h, t1, 0.016),
            '2c3339',
          )
        }
        const xpos = x
        stick(f(xpos, t0, 0.064), f(xpos, t1 + 0.002, 0.064), 0.046, vary(pick(slates)), 0.06, 7)
      }
      stick(f(x, 1, 0.064), f(x, 1.012, 0.064), 0.063, '38404b', 0.065, 11, true)
      stick(f(x, 1.011, 0.064), f(x, 1.015, 0.064), 0.037, '6c7474', 0.034, 10, true)
    }
    for (const sign of [-1, 1]) {
      const x = half * sign
      arc((t) => f(x, t, 0.058), steps, 0.093, '343f4b', 0.088, 10)
      arc((t) => f(x, t, 0.128), steps, 0.036, '65707b', 0.028, 7)
      for (let j = 0; j < steps; j++)
        quad(
          f(x, j / steps, -0.105),
          f(x, (j + 1) / steps, -0.105),
          f(x, (j + 1) / steps, 0.07),
          f(x, j / steps, 0.07),
          '49505b',
        )
    }
  }
  roof(-0.17, 2.59, 7.055, 5.593, 3.038, 17, 32, 0.19)
  roof(-0.17, -2.87, 7.055, 5.593, 3.038, 17, 32, 0.19)
  roof(1.923, 3.709, 3.565, 2.824, 2.876, 11, 30, 0.105)
  roof(-2.432, -3.05, 2.92, 2.635, 1.24, 4, 12, 0.045)
  for (let j = 0; j < 38; j++) {
    const f = (i, h) => [(i - 19) * 0.166, 7.1 + Math.pow(Math.abs(i - 19) / 19, 7) * 0.213 + h, -0.17]
    stick(f(j, 0), f(j + 1, 0), 0.141, vary('424a56'), 0.142, 9, true)
    stick(f(j, 0.138), f(j + 1, 0.138), 0.063, '586271', 0.072, 8, true)
  }
  for (let k of [-1, 1])
    stick([3.04 * k, 7.21, -0.17], [3.188 * k, 7.43, -0.17], 0.131, '353844', 0.105, 9, true)
  // Parallel-transport frame for uninterrupted curved forms and hollow spouts.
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
  function pottery(x, y, z) {
    use(iron)
    const cel = 'd9e3d6',
      blue = '3b676b',
      band = '6b9993',
      shade = '9fbbb1'
    lathe(
      x,
      y,
      z,
      [
        [0, 0.081],
        [0.009, 0.088, band],
        [0.019, 0.088, shade],
        [0.029, 0.112],
        [0.058, 0.14],
        [0.09, 0.155],
        [0.124, 0.159],
        [0.15, 0.152],
        [0.173, 0.14],
        [0.189, 0.121],
        [0.193, 0.114, blue],
        [0.201, 0.09],
        [0.206, 0.094, shade],
        [0.214, 0.116, blue],
        [0.221, 0.116, cel],
        [0.224, 0.106, band],
        [0.232, 0.083],
        [0.237, 0.048],
        [0.238, 0.024],
        [0.249, 0.019, band],
        [0.26, 0.032],
        [0.274, 0.024],
        [0.278, 0, shade],
      ],
      cel,
      40,
    )
    sweep(
      (t) => [x + 0.123 + 0.172 * t, y + 0.079 + 0.155 * t * t * (2.31 - 1.31 * t), z],
      (t) => 0.052 - 0.035 * t + 0.006 * t ** 8,
      (t) => (t > 0.94 ? band : cel),
      22,
      16,
      true,
    )
    sweep(
      (t) => [x - 0.093 - 0.142 * sin(t * PI), y + 0.112 + 0.081 * cos(t * PI), z],
      (t) => 0.014 + 0.009 * Math.pow(2 * t - 1, 4),
      (t) => (t > 0.9 || t < 0.1 ? band : cel),
      24,
      10,
    )
    for (let i of [-1, 1]) {
      lathe(
        x + i * 0.323,
        y,
        z + 0.077,
        [
          [0, 0.041],
          [0.007, 0.042, blue],
          [0.012, 0.051],
          [0.022, 0.058],
          [0.046, 0.069],
          [0.069, 0.082],
          [0.073, 0.083, band],
          [0.076, 0.084],
          [0.079, 0.084, blue],
          [0.079, 0.077],
          [0.058, 0.066, shade],
          [0.059, 0.061, 'bb7d35'],
          [0.059, 0, '894619'],
        ],
        cel,
        28,
      )
    }
    // Painted sprig follows the belly. Short tapered strokes, no image or decal.
    const paint = (q, h) => {
      const radii = [
        [0.058, 0.14],
        [0.09, 0.155],
        [0.124, 0.159],
        [0.15, 0.152],
        [0.173, 0.14],
        [0.189, 0.121],
      ]
      const i = radii.findIndex(([y]) => y >= h)
      const [a0, r0] = radii[i - 1],
        [a1, r1] = radii[i],
        R = r0 + ((r1 - r0) * (h - a0)) / (a1 - a0) + 0.0011
      return [x + sin(q) * R, y + h, z + cos(q) * R]
    }
    const ink = (u, h, span, lift, w, leaf) => {
      const path = (t, k) =>
        paint(
          u + t * span,
          h + t * lift + (leaf ? 0.0032 : 0) * sin(t * PI) + k * w * (leaf ? sin(t * PI) : 1 - 0.65 * t),
        )
      for (let j = 0; j < 9; j++) {
        const f = j / 9,
          t = (j + 1) / 9
        quad(path(f, -1), path(f, 1), path(t, 1), path(t, -1), leaf ? band : blue, blue)
      }
    }
    for (const [angle, theight, span] of [
      [-0.41, 0.07, 0.53],
      [-0.113, 0.065, 0.59],
    ]) {
      ink(angle, theight, span, 0.087, 0.0033, false)
      for (let j = 0; j < 4; j++) {
        const t = 0.187 + 0.201 * j
        ink(
          angle + t * span,
          theight + t * 0.087,
          j % 2 === 0 ? -0.126 : 0.187,
          j % 2 === 0 ? 0.029 : 0.006,
          j % 2 === 0 ? 0.0061 : 0.0044,
          true,
        )
      }
    }
  }
  for (let x of [-1.682, 1.664]) {
    use(timber)
    const top = m(hue(pick(woods)), hue('a36a3d'), 0.57)
    for (let plank = -1; plank <= 1; plank++) {
      const z = 2.524 + 0.244 * plank
      box(x, 1.147, z, 1.468, 0.096, 0.238, tint(top, [0.87, 1.08, 0.94][plank + 1]))
      use(iron)
      for (let sign of [-1, 1])
        stick(
          [x + sign * 0.607, 1.193, z],
          [x + sign * 0.607, 1.196, z],
          0.016,
          '5c3624',
          0.014,
          10,
          true,
        )
      use(timber)
    }
    for (let sign of [-1, 1]) {
      box(x + sign * 0.611, 0.67, 2.524, 0.043, 0.071, 0.56, tung)
      box(x, 0.991, 2.524 + sign * 0.328, 1.33, 0.026, 0.024, 'af7442')
      for (let side of [-1, 1]) {
        const px = x + side * 0.611
        stick(
          [px, 0.889, 2.524 + 0.28 * sign],
          [px - side * 0.165, 0.997, 2.524 + 0.28 * sign],
          0.025,
          tung,
          0.034,
          6,
        )
      }
      box(x + 0.88 * sign, 0.626, 2.524, 0.052, 0.067, 0.675, '86532d')
      box(x + 0.88 * sign, 0.805, 2.524, 0.187, 0.048, 0.78, middle)
    }
    for (let i of [-1, 1]) {
      box(x, 1.04, 2.524 + 0.302 * i, 1.332, 0.12, 0.053, middle)
      for (let j of [-1, 1]) box(x + 0.611 * j, 0.785, 2.524 + 0.28 * i, 0.094, 0.7, 0.094, middle)
      box(x + 0.88 * i, 0.856, 2.524, 0.246, 0.069, 0.902, tung)
      for (let j of [-1, 1]) box(x + 0.88 * i, 0.64, 2.524 + j * 0.307, 0.144, 0.412, 0.07, pine)
    }
    pottery(x, 1.195, 2.568)
  }
  for (let [x, z, siz] of [
    [-3.16, 3.12, 0.408],
    [-3.39, 2.55, 0.277],
    [1.87, -2.99, 0.32],
  ]) {
    use(iron)
    lathe(
      x,
      0.006,
      z,
      [
        [0, 0.62 * siz],
        [0.64 * siz, 0.92 * siz],
        [1.28 * siz, siz],
        [1.62 * siz, 0.734 * siz],
        [1.68 * siz, 0.81 * siz],
        [1.76 * siz, 0.79 * siz, 'b29964'],
        [1.76 * siz, 0.713 * siz],
        [1.688 * siz, 0.676 * siz],
        [1.32 * siz, 0.836 * siz, '513d30'],
        [1.32 * siz, 0, '2b3433'],
      ],
      '5e4a38',
      28,
    )
  }
  // Ground flora and stone scatter, asymmetric, no display base
  use(stone)
  for (let i = 0; i < 185; i++) {
    const th = r(0, T),
      rr = r(0.95, 1.27),
      x = 3.65 * rr * Math.sign(cos(th)) * Math.pow(Math.abs(cos(th)), 0.53),
      z = 0.55 + 3.45 * rr * Math.sign(sin(th)) * Math.pow(Math.abs(sin(th)), 0.53)
    if (z > 3.3 && Math.abs(x) < 1.45) continue
    let b = r(0.035, 0.235) * (rnd() < 0.22 ? 1.7 : 1)
    block(x, 0.003, z, b, b * r(0.17, 0.54), b * r(0.61, 1.31), vary(pick(rocks)), b * 0.22, th)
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
  use(grass)
  const groundLeaves = ['69702c', '5b6924', '8d9546', '41542d', '6f7b37', '87913e', '949648']
  for (let [x, z, b] of [
    [3.12, 3.14, 0.61],
    [3.31, 2.13, 0.37],
    [3.78, -1.72, 0.68],
    [-3.12, 1.88, 0.61],
    [-2.86, 3.69, 0.36],
    [3.13, -2.34, 0.51],
    [-1.97, -2.9, 0.43],
    [2.49, 3.797, 0.24],
    [4.26, 0.51, 0.56],
    [4.15, -0.46, 0.61],
    [-3.21, -1, 0.46],
  ]) {
    for (let j = 0; j < 17; j++) {
      const phi = r(0, T),
        l = r(0.57, 1.33) * b,
        dx = l * cos(phi),
        dz = l * sin(phi),
        o = r(0.24, 0.97)
      const p = [x, 0.062, z],
        q = [x + dx * o, 0.08 + l * (1.27 - o), z + dz * o]
      leaf(p, q, r(0.043, 0.092) * l, pick(groundLeaves), [-sin(phi), 0, cos(phi)], l * 0.39)
    }
  }
  for (let i = 0; i < 295; i++) {
    const z = r(-2.89, 3.66),
      x = (i % 4 === 0 ? -1 : 1) * r(2.823, 4.03)
    if ((z > 1.4 && Math.abs(x) > 3.39) || x < -3.37) continue
    const h = 0.09 + 0.15 * rnd(),
      b = 0.062
    for (let j = 0; j < 6; j++) {
      const p = [x + r(-0.08, 0.08), 0.025, z + r(-0.077, 0.077)],
        ang = r(0, T),
        top = a(p, [0.122 * cos(ang), h * r(0.3, 1.36), 0.122 * sin(ang)])
      const l = m(p, top, 0.48)
      l[1] += 0.054
      const u = [0.012 * sin(ang), 0, -0.012 * cos(ang)],
        c = pick(groundLeaves)
      tri(p, a(l, u), d(l, u), tint(c, 0.44), c)
      tri(a(l, u), d(l, u), top, c, tint(c, 1.63))
    }
  }
  for (let i = 0; i < 180; i++) {
    const x = r(-3.72, 4.94),
      z = r(-3.03, 5.63)
    if (Math.abs(x) < 2.78 && z < 3.55) continue
    const t = r(0, T),
      p = [x, 0.026 + (z > 4.37 && Math.abs(x) < 1.96 ? 0.044 : 0), z]
    leaf(
      p,
      a(p, [cos(t) * 0.166, 0.004, sin(t) * 0.166]),
      0.023,
      pick(['987438', 'c29032', '94823d', 'b76424']),
      [-sin(t), 0, cos(t)],
      0.014,
    )
  }
  // Culms, branchlets, tips and both sides of every leaf all share the same moving mesh.
  const canes = [
    [3.49, -1.91, 6.71, 0.07, -0.39],
    [3.63, -1.5, 5.92, 0.66, -0.37],
    [3.69, -1.47, 7.74, -0.06, 0.21],
    [3.731, -1.068, 5.57, 0.53, 0.28],
    [3.75, -0.806, 6.865, 0.719, -0.25],
    [3.477, -0.597, 5.08, 0.1, 0.505],
    [3.38, -0.772, 7.23, 0.074, 0.63],
    [3.887, -0.32, 4.83, 0.717, 0.415],
    [3.647, -0.048, 5.674, -0.349, 0.833],
    [3.993, 0.012, 5.29, 0.507, 0.103],
    [3.615, 0.233, 4.03, 0.35, 1.045],
    [3.284, 0.338, 4.554, -0.273, 0.972],
    [3.821, 0.701, 3.62, 0.417, 0.594],
  ]
  for (const [index, [x, z, H, dx, dz]] of canes.entries()) {
    begin('Bamboo_' + String(index).padStart(2, '0'))
    const radius = r(0.031, 0.049)
    const point = (t) => [
      x + dx * t * t + 0.073 * sin(t * 5 + index),
      H * t,
      z - 0.52 + dz * t * t + 0.056 * sin(t * 7 + index),
    ]
    g.wind = {
      id: index,
      points: Array.from({ length: 11 }, (_, i) => point(0.107 + 0.087 * i)),
      stiff: H / 6,
    }
    // Distance from the axis controls secondary tip bending without detaching any joints.
    g.flex = (p) => {
      const u = Math.max(0, Math.min(1, p[1] / H)),
        c = point(u)
      return [Math.min(1, Math.max(0, Math.hypot(p[0] - c[0], p[2] - c[2]) - 0.092) / 1.03), u]
    }
    const N = Math.floor(H / 0.39)
    for (let j = 0; j < N; j++) {
      const t = j / N,
        w = radius * (1 - t * 0.76),
        p = point(t),
        q = point((j + 1) / N)
      const c = pick(['536126', '566531', '424e25', '6a762a'])
      stick(p, q, w, c, w * 0.934, 8)
      stick(p, m(p, q, 0.073), w * 1.17, '8f984d', w, 8)
      stick(m(p, q, 0.077), m(p, q, 0.125), w * 1.045, '364328', w * 1.068, 7)
      if (j < N * 0.529) continue
      let theta = j * 2.387 + index * 1.88
      for (let b = 0; b < (rnd() > 0.47 ? 2 : 1); b++) {
        theta += b * 2.57
        let width = r(0.56, 1.135) * (0.37 + (0.98 - t) * 1.52)
        const len = Math.max(0.277, width),
          bx = Math.max(3.124 - p[0], cos(theta) * len),
          bz = sin(theta) * len,
          up = r(0.03, 0.39) + t * t * 0.222
        const br = (u) => a(p, [bx * u, u * up + 0.197 * sin(PI * u), bz * u])
        arc(br, 4, w * 0.46, '576126', 0.005, 4)
        const hueGroup = pick(
          t > 0.85
            ? ['718632', '91a439', '879836', '809336', '5a7226']
            : ['395025', '495f24', '355a32', '56722c', '587831', '778b2c'],
        )
        for (let k = 0; k < 4; k++) {
          const base = br(0.36 + k * 0.192),
            sgn = k % 2 === 0 ? -1 : 1,
            ang = theta + sgn * r(0.26, 1.24),
            lg = r(0.176, 0.365)
          const end = a(base, [lg * cos(ang), r(-0.103, 0.187), lg * sin(ang)])
          stick(base, end, 0.0084, '60712d', 0.003, 4)
          for (let j = 0; j < 7; j++) {
            const a1 = ang + (j % 2 === 0 ? -1 : 1) * r(0.25, 1.17) * (j === 6 ? 0.22 : 1),
              L = r(0.196, 0.392)
            const root = m(base, end, 0.16 + (0.84 * j) / 6)
            const tip = a(root, [L * cos(a1), L * r(-0.976, 0.33), L * sin(a1)])
            const normal = unit([-sin(a1), r(-1.3, 1.3), cos(a1)])
            leaf(root, tip, L * r(0.058, 0.11), vary(hueGroup, 0.39), normal, L * 0.254, 0.27)
          }
        }
      }
    }
    // The creepers are part of the individual culms, including shadow geometry.
    // No vines bridge two independently moving stems.
    if ([1, 4, 7, 11, 12].includes(index)) {
      const save = state
      state = 5713 + index * 734
      const top = { 1: 3.96, 4: 2.37, 7: 2.94, 11: 3.04, 12: 1.97 }[index]
      const theta = (t) => index + (index % 2 ? 1 : -1) * (top * t * 6.3 + sin(t * 16) * 0.57)
      const spiral = (t) => {
        const h = (0.023 + top * t) / H,
          angle = theta(t),
          b = radius * (1 - 0.76 * h) + 0.012 + 0.006 * cos(31 * t)
        return a(point(h), [b * cos(angle), 0, b * sin(angle)])
      }
      arc(spiral, 56, 0.015, '715032', 0.004, 6)
      for (let j = 0; j < top * 16; j++) {
        const t = j / (top * 16),
          angle = theta(t) + r(-0.63, 0.63)
        if (sin(t * 17 + index) < -0.46 && rnd() < 0.74) continue
        ivyNode(spiral(t), angle, r(0.091, 0.203) * (1 - 0.3 * t))
      }
      for (let k = 0; k < 3; k++) {
        const t = 0.255 + 0.29 * k + r(-0.065, 0.065),
          turn = theta(t),
          reach = r(0.105, 0.286),
          root = spiral(t)
        const l = r(0.31, 0.78)
        const trail = (f) =>
          a(root, [
            reach * sin(f * 2.1) * cos(turn) + 0.041 * sin(6.2 * f),
            0.106 * sin(f * 3.8) - l * f * f,
            reach * sin(f * 2.1) * sin(turn) + 0.044 * sin(f * 9),
          ])
        pendant(trail, 10, 0.147)
      }
      state = save
    }
  }
  // Folded, cordate ivy. Asymmetric pale sectors along a few margins, incised midrib.
  function ivyNode(p, theta, len) {
    const out = [cos(theta), 0, sin(theta)],
      side = [-sin(theta), 0, cos(theta)]
    const base = a(a(p, s(out, len * r(0.31, 0.66))), s(Y, r(0.002, 0.049)))
    stick(p, base, 0.0042, '878043', 0.0027, 4)
    const tilt = r(0.24, 1.21),
      dir = a(s(Y, -sin(tilt)), s(out, cos(tilt))),
      up = cross(side, dir)
    const color = vary(
      pick(['587637', '819542', '477345', '437147', '5d893f', '3f6535', '95a94f']),
      0.18,
    )
    const speck = pick(['d3c688', 'c1ce7e', 'dace98'])
    const mid = (t) => a(a(base, s(dir, t * len)), s(up, 0.105 * len * sin(PI * t)))
    for (let sign of [-1, 1]) {
      const edge = (t, w) => a(a(mid(t), s(side, w * sign * len)), s(up, -0.28 * w * len))
      const f = edge(-0.086, 0.217),
        g = edge(0.233, 0.43),
        h = edge(0.59, 0.296),
        e = mid(1),
        q = mid(0.26),
        u = mid(0.63)
      const c = tint(color, sign === 1 ? 1.06 : 0.79)
      tri(base, f, g, tint(c, 0.74), c)
      tri(base, g, q, c, tint(c, 1.15))
      const fleck = rnd() < 0.37
      const i = m(q, g, r(0.3, 0.93)),
        j = m(u, h, r(0.47, 0.93))
      quad(q, i, j, u, c, tint(c, 1.23))
      quad(i, g, h, j, fleck ? speck : c, tint(c, 1.31))
      tri(u, h, e, tint(c, 1.22), fleck ? speck : tint(c, 1.67))
      const vein = s(side, sign * len * 0.018)
      tri(
        a(mid(0.0), s(up, 0.001)),
        a(a(mid(0.26), vein), s(up, 0.0015)),
        a(mid(0.85), s(up, 0.002)),
        tint(speck, 0.64),
        c,
      )
    }
  }
  function pendant(path, n, size) {
    arc(path, n, 0.0065, '856638', 0.0025, 5)
    for (let k = 1; k <= n; k++)
      ivyNode(path(k / n), k * 2.38 + 0.48, size * r(0.74, 1.39) * (1 - (0.48 * k) / n))
  }
  const potted = begin('Potted')
  // A Longquan-green fluted jar and a shallower iron-rich earthenware basin.
  function jardiniere(x, z, Y0, R, H, green) {
    use(iron)
    const shell = green ? '81a99a' : 'b1633e',
      rim = green ? 'bdc9a4' : 'd99a65',
      base = green ? '45645d' : '78422d'
    const profile = [
      [0, 0.58],
      [0.094, 0.61, base],
      [0.125, 0.54, shell],
      [0.19, 0.64],
      [0.33, 0.8],
      [0.56, 0.92],
      [0.82, 0.96],
      [0.84, 0.935, base],
      [0.9, 0.934],
      [0.924, 1, rim],
      [0.988, 1],
      [1, 0.936, rim],
      [0.964, 0.859, base],
      [0.851, 0.85],
      [0.85, 0, '453423'],
    ]
    lathe(
      x,
      Y0,
      z,
      profile.map(([h, r, c]) => [H * h, R * r, c]),
      shell,
      32,
    )
    for (let i = 0; i < (green ? 24 : 17); i++) {
      const t = (i * T) / (green ? 24 : 17)
      const at = (r, h) => [x + cos(t) * R * r, Y0 + h * H, z + sin(t) * R * r]
      if (green)
        arc(
          (k) => at(0.636 + 0.364 * (1 - (1 - k) ** 2.46) - k * 0.05, 0.19 + 0.627 * k),
          6,
          0.005,
          '97b8a2',
          0.007,
          5,
        )
      else stick(at(0.929, 0.66), at(0.943, 0.768), 0.009, base, 0.004, 5)
    }
    for (let i = 0; i < 41; i++) {
      const ang = r(0, T),
        rad = R * r(0.03, 0.692),
        w = R * r(0.043, 0.171)
      lathe(
        x + cos(ang) * rad,
        Y0 + H * 0.846,
        z + sin(ang) * rad,
        [
          [0, w],
          [w * 0.51, w * 0.78],
          [w * 0.71, 0],
        ],
        pick(['818534', '506134', '987455', '6f783a', '434d2a']),
        6,
      )
    }
    use(potted)
  }
  // Little nested cups of petals with a stamen cluster.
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
  // Asymmetric camellia. Rigid roots and trunk live in the stationary kiln mesh.
  // Each bough starts in the fixed wood. Its flex increases along its own length.
  jardiniere(-2.186, 3.977, 0.005, 0.368, 0.284, true)
  const base = [-2.186, 0, 3.977],
    B = (x, y, z) => a(base, [x, y, z])
  const trunk = [
    B(-0.108, 0.227, 0.027),
    B(-0.158, 0.322, 0.038),
    B(-0.125, 0.424, 0.02),
    B(-0.026, 0.483, -0.011),
    B(0.098, 0.519, -0.036),
    B(0.148, 0.61, -0.059),
    B(0.099, 0.69, -0.088),
    B(0.16, 0.787, -0.097),
    B(0.295, 0.838, -0.057),
    B(0.37, 0.888, 0.008),
    B(0.362, 0.944, 0.037),
  ]
  const bark = (t, j) =>
    tint(
      ['654330', '734d35', '533724', '7f5739', '59422f', '745139', '60422e'][j % 7],
      0.79 + 0.2 * sin(t * 26 + j * 3.37) + 0.13 * cos(t * 14 + j * 0.6),
    )
  use(iron)
  const spine = curve(trunk)
  sweep(spine, (t) => 0.014 + 0.078 * (1 - t) ** 1.46 + 0.006 * cos(23 * t), bark, 46, 15)
  // Flared roots follow the surface of the soil, tapering into moss.
  for (let k = 0; k < 9; k++) {
    const q = k * 2.4,
      dist = 0.186 + 0.077 * cos(q),
      root = a(trunk[0], [dist * cos(q), 0.002, dist * sin(q)])
    sweep(
      curve([trunk[1], a(m(trunk[1], root, 0.49), [0.024 * sin(q), -0.016, 0.018 * cos(q)]), root]),
      (t) => 0.004 + 0.043 * (1 - t) ** 1.3,
      bark,
      9,
      7,
    )
  }
  for (let j = 0; j < 7; j++) {
    const root = (t) =>
      a(spine(t * 0.69), [
        (0.082 - 0.065 * t) * cos(j * 2.4 + 0.79 * t),
        0.005,
        (0.082 - 0.065 * t) * sin(j * 2.4 + 0.79 * t),
      ])
    sweep(root, (t) => 0.009 * (1 - 0.84 * t), bark, 30, 5)
  }
  for (let i = 0; i < 95; i++) {
    const angle = i * 2.4,
      dist = r(0.038, 0.265),
      radius = r(0.012, 0.047)
    const x = base[0] + cos(angle) * dist,
      z = base[2] + sin(angle) * dist
    lathe(
      x,
      0.243,
      z,
      [
        [0, radius],
        [radius * 0.47, radius * 0.87],
        [radius * 0.81, 0],
      ],
      vary(pick(['687634', '566935', '87953a', 'a5a84a']), 0.24),
      7,
    )
  }
  // The long right bough falls below the shoulder. Its tip turns back towards the light.
  const sprays = [
    [
      4,
      [
        [0.197, 0.542, -0.007],
        [0.321, 0.496, 0.031],
        [0.491, 0.414, 0.073],
        [0.626, 0.337, 0.09],
        [0.717, 0.362, 0.111],
      ],
      0.178,
      1,
    ],
    [
      4,
      [
        [0.164, 0.557, -0.019],
        [0.28, 0.557, 0.064],
        [0.402, 0.602, 0.102],
      ],
      0.168,
      0,
    ],
    [
      3,
      [
        [-0.126, 0.56, -0.012],
        [-0.248, 0.557, -0.002],
        [-0.352, 0.592, -0.075],
        [-0.426, 0.646, -0.087],
      ],
      0.186,
      1,
    ],
    [
      5,
      [
        [0.156, 0.682, -0.193],
        [0.251, 0.727, -0.247],
        [0.354, 0.698, -0.298],
      ],
      0.168,
      0,
    ],
    [
      7,
      [
        [-0.008, 0.802, -0.113],
        [-0.144, 0.811, -0.051],
        [-0.155, 0.876, 0.014],
      ],
      0.138,
      0,
    ],
    [
      8,
      [
        [0.392, 0.786, -0.055],
        [0.488, 0.75, -0.027],
        [0.59, 0.755, 0.023],
      ],
      0.188,
      1,
    ],
    [
      8,
      [
        [0.241, 0.875, 0.011],
        [0.16, 0.816, 0.127],
        [0.11, 0.803, 0.211],
      ],
      0.162,
      1,
    ],
    [
      9,
      [
        [0.342, 0.993, 0.01],
        [0.256, 1.054, -0.029],
        [0.209, 1.098, -0.068],
      ],
      0.184,
      0,
    ],
    [
      10,
      [
        [0.41, 0.985, 0.066],
        [0.463, 0.976, 0.09],
      ],
      0.122,
      0,
    ],
  ]
  const length = (p) => Math.hypot(...p)
  function flexible(root, range) {
    g.flex = (p) => {
      const t = Math.min(1, Math.max(0, (length(d(p, root)) - 0.058) / range))
      return [t * t * (2 - t), 0]
    }
  }
  const afterBody = state
  state = 382779
  for (const [id, [attach, controls, size, flowers]] of sprays.entries()) {
    const root = trunk[attach],
      path = curve([root, ...controls.map((p) => B(...p))]),
      tip = path(1),
      reach = length(d(root, tip))
    if (id === 0) use(potted)
    else begin('Sprig_' + (13 + id))
    flexible(root, reach + 0.067)
    g.wind = {
      id: id + 13,
      points: Array.from({ length: 7 }, (_, j) => path(j / 6)),
      stiff: 0.18 + 0.335 * reach,
      rig: {
        parent: -1,
        type: 1,
        L: reach,
        rate: 9.8 / Math.sqrt(0.51 + reach),
        diameter: 0.021 + reach * 0.027,
      },
    }
    sweep(path, (t) => 0.006 + (0.015 + reach * 0.027) * (1 - t) ** 1.34, bark, 22, 9)
    for (let k = 0; k < 15; k++) {
      const theta = k * 2.4 + id * 3.45
      const u = 0.43 + k * 0.038,
        from = path(u),
        end = a(m(from, tip, 0.59), [
          size * 0.78 * cos(theta),
          size * r(-0.29, 0.49),
          size * 0.63 * sin(theta),
        ])
      const fork = curve([from, a(m(from, end, 0.52), [0.009, 0.018, -0.01]), end])
      sweep(
        fork,
        (t) => 0.007 - 0.004 * t,
        () => (k % 3 === 0 ? '7b5733' : '58472a'),
        5,
        4,
      )
      for (let j = 0; j < 5; j++) {
        const phi = theta + 2.42 * j,
          L = r(0.069, 0.133),
          p = fork(0.26 + 0.185 * j)
        const dest = a(p, [L * cos(phi), L * (r(-0.76, 0.32) + (k === 14 ? 0.3 : 0)), L * sin(phi)])
        const c = vary(
          pick(['32593b', '37532a', '55733a', '234c31', '4e733a', '617d36', '76923d']),
          0.22,
        )
        const side = unit([-sin(phi), r(-0.6, 0.6), cos(phi)])
        leaf(p, dest, L * r(0.19, 0.285), c, side, L * 0.215, 0.34)
        if (j % 2 === 0) {
          const h = a(m(p, dest, 0.385), s(Y, 0.215 * L + 0.001))
          tri(p, a(h, s(side, 0.0016)), a(h, s(side, -0.0016)), c, '96a364')
        }
      }
    }
    if (flowers) {
      const dir = unit([id === 2 ? -0.46 : 0.34, r(0.25, 0.83), 0.84])
      const at = a(tip, s(dir, size * 0.76))
      stick(tip, at, 0.007, '4b5c21', 0.004, 5)
      blossom(at, dir, id === 6 ? 0.069 : 0.056)
    }
    if ([0, 1, 2, 5, 7].includes(id)) {
      const end = a(tip, [(id % 2 ? 1 : -1) * 0.088, 0.076, 0.072])
      stick(tip, end, 0.005, '516332', 0.003, 5)
      lathe(
        ...end,
        [
          [0, 0.011],
          [0.011, 0.019, '748134'],
          [0.029, 0.015, 'b63429'],
          [0.041, 0, 'ed6355'],
        ],
        'a33124',
        8,
      )
    }
  }
  state = afterBody
  // Cymbidium pot opposite the camellia
  jardiniere(2.123, 3.938, 0.005, 0.271, 0.363, false)
  begin('Sprig_22')
  g.wind = {
    id: 22,
    points: [
      [2.123, 0.716, 3.938],
      [2.123, 0.47, 3.938],
    ],
    stiff: 1,
  }
  g.flex = (p) => [Math.min(1, Math.max(0, (p[1] - 0.33) * 1.6)), 0]
  for (let i = 0; i < 41; i++) {
    const phi = i * 2.3999,
      L = r(0.19, 0.535),
      H = r(0.217, 0.49),
      O = r(0.023, 0.119)
    const mid = (u) => [
      2.123 + (O + L * u ** 1.48) * cos(phi),
      0.31 + H * sin(u * 2.18) + (0.36 - L) * u * u * 1.88,
      3.938 + (O + L * u ** 1.48) * sin(phi),
    ]
    const side = [-sin(phi), 0, cos(phi)],
      width = r(0.013, 0.03),
      c = pick(['788434', '4a612c', '8c9d48', '3b602f', '667b33'])
    for (let k = 0; k < 9; k++) {
      const P = mid(k / 9),
        Q = mid((k + 1) / 9),
        w = (t) => width * (0.59 + 0.53 * sin(PI * t)) * (1 - t ** 5)
      for (let sign of [-1, 1])
        quad(
          P,
          a(P, s(side, w(k / 9) * sign)),
          a(Q, s(side, w((k + 1) / 9) * sign)),
          Q,
          tint(c, 0.61 + 0.09 * k),
          tint(c, (sign > 0 ? 0.88 : 0.74) + 0.091 * k),
        )
    }
  }
  for (let k of [-1, 1]) {
    const stem = (t) => [2.12 + k * 0.228 * t * t, 0.316 + (0.643 + 0.073 * k) * t, 3.95 + 0.086 * t]
    arc(stem, 9, 0.009, '838436', 0.004, 5)
    for (let i = 0; i < 5; i++) {
      const P = stem(0.55 + i * 0.109),
        dir = [0.59 * cos(2.4 * i), 0.34, 0.637 + 0.37 * sin(i * 2.4)],
        at = a(P, s(dir, 0.081))
      stick(P, at, 0.004, '94a251', 0.003, 5)
      blossom(at, dir, 0.049 - i * 0.003, true)
    }
  }
  // A trailing planter secured just inside the balcony, its shoots spilling over the handrail.
  use(iron)
  lathe(
    -1.638,
    4.01,
    2.258,
    [
      [0, 0.136],
      [0.031, 0.145],
      [0.158, 0.185],
      [0.194, 0.191, 'c9874b'],
      [0.207, 0.172],
      [0.178, 0, '423924'],
    ],
    '995331',
    22,
  )
  use(timber)
  box(-1.638, 3.986, 2.262, 0.485, 0.056, 0.381, '965b36')
  for (let i of [-1, 1]) box(-1.638 + i * 0.148, 3.821, 2.255, 0.051, 0.292, 0.208, '764d31')
  begin('Sprig_23')
  g.wind = {
    id: 23,
    points: [
      [-1.638, 4.285, 2.29],
      [-1.638, 3.96, 2.639],
    ],
    stiff: 1,
  }
  g.flex = (p) => [
    Math.max(0, Math.min(1, (p[2] - 2.38) * 0.8 + Math.abs(p[1] - 4.21) * 1.64 - 0.04)),
    0,
  ]
  for (let j = 0; j < 13; j++) {
    const theta = j * 2.39,
      reach = r(0.16, 0.327)
    const br = (t) => [
      -1.638 + reach * t * cos(theta),
      4.193 + 0.16 * sin(t * 2.37),
      2.258 + reach * t * sin(theta),
    ]
    pendant(br, 5, 0.109)
  }
  for (let j = 0; j < 6; j++) {
    const xoff = (j - 2.5) * 0.169,
      drop = [0.096, 0.32, 0.252, 0.49, 0.185, 0.074][j]
    const br = (t) => [
      -1.638 + xoff * Math.min(1, t * 2) + 0.053 * sin(t * 10 + j),
      4.198 + 0.127 * sin(t * PI) - drop * Math.max(0, (t - 0.52) / 0.48) ** 1.24,
      2.29 + 0.342 * Math.min(1, t * 2.1) + 0.043 * sin(11 * t + j),
    ]
    pendant(br, 15, 0.132)
  }
  cloth.wind = {
    id: 24,
    points: [
      [-0.72, 2.46, 3.553],
      [0, 2.46, 3.553],
      [0.72, 2.46, 3.553],
    ],
    stiff: 1,
  }
  return groups
}
