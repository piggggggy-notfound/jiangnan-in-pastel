// Bent trunk in a bank-local coordinate frame. The leading boughs grow into free space.
// Each ring of wood and all leaves at a node share its curvilinear attachment weight.
export function grow(api, x, y, z, h, pal, flower, willow, autumn, china) {
  const {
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
    serial,
    pos,
    blossom,
  } = api
  const { sin, cos, PI } = Math
  const side = x < 0 ? 1 : -1,
    lean = willow ? 0.128 : 0.07
  const at = (X, Y, Z = 0) => [x + side * h * X, y + h * Y, z + h * Z]
  const bark = (u, i) =>
    tint(
      ['302f28', '484237', '342f27', '625440', '453e33', '262b27', '584930'][i % 7],
      0.75 + 0.45 * sin(i + u * 7) ** 2,
    )
  const old = curve([
    at(0, 0),
    at(-0.021, 0.108, 0.015),
    at(-0.008, 0.162, 0.03),
    at(0.068, 0.276, 0.018),
    at(lean, 0.331),
    at(lean + 0.02, 0.42, -0.032),
    at(lean, 0.498, -0.031),
    at(lean + 0.04, 0.624, -0.015),
    at(lean + 0.049, 0.692),
  ])
  use(iron)
  sweep(
    old,
    (t) => h * (0.012 + 0.029 * (1 - t) + 0.022 * Math.exp(-t * 23) + 0.009 * sin(9 * t) ** 8),
    bark,
    36,
    14,
  )
  for (let i = 0; i < 6; i++) {
    const w = i * 2.4,
      root = old(0.113)
    sweep(
      curve([
        root,
        m(root, at(0.079 * cos(w), 0, 0.071 * sin(w)), 0.56),
        at(r(0.057, 0.116) * cos(w), 0.002, 0.101 * sin(w)),
      ]),
      (t) => h * (0.021 - 0.019 * t),
      bark,
      6,
      6,
    )
  }
  // Interrupted skin ridges, callus curls and moss on the sheltered side.
  for (let j = 0; j < (api.small ? 11 : 28); j++) {
    const w = r(0, 6.28),
      u = r(0.012, 0.73),
      len = r(0.041, 0.21)
    sweep(
      (t) => {
        const q = u + t * len,
          e = w + 0.147 * sin(q * 24)
        const R = h * (0.011 + 0.029 * (1 - q) + 0.022 * Math.exp(-q * 23) + 0.009 * sin(9 * q) ** 8)
        return a(old(q), [R * cos(e), 0, R * sin(e)])
      },
      (t) => h * (0.0004 + 0.0025 * sin(PI * t)),
      () => (j % 4 === 0 ? '82804e' : j % 2 ? '262c29' : '897956'),
      8,
      4,
    )
  }
  const gap = willow ? 0.078 : 0.05
  const leafPalette = willow
    ? ['536f48', '789456', '596e37', '91a852', '3d643e', '7f994e']
    : autumn
      ? ['903824', 'c85225', 'af3923', '932b19', 'e68939', 'cc6028']
      : flower
        ? ['355842', '526e43', '76934e', '2b5443', '617a49']
        : china
          ? ['274b3c', '486942', '607a42', '75964b', '324a37', '566840']
          : pal
  let u = 0,
    f = 0
  function limb(path, diameter, parent, type, steps, sideCount) {
    const k = serial(),
      mesh = begin('Branch_' + k)
    const points = Array.from({ length: 7 }, (_, i) => pos(path(i / 6)))
    let L = 0
    for (let i = 1; i < 7; i++) L += Math.hypot(...d(points[i], points[i - 1]))
    const hanging = type === 2
    // Calibre and reach govern effective compliance and period. Type 0 carries subsidiary branches.
    const give =
      (type === 0 ? 0.082 : hanging ? 0.478 : 0.355) *
      Math.min(
        1.39,
        Math.max(0.64, (L / (diameter * 2) / (type === 0 ? 8 : hanging ? 109 : 19)) ** 0.54),
      )
    const rate =
      (type === 0 ? 6.2 : hanging ? 5.65 : 9.4) *
      Math.min(1.39, Math.max(0.74, Math.sqrt((type === 0 ? 1.12 : hanging ? 1.82 : 0.81) / L))) *
      r(0.865, 1.14)
    mesh.wind = { id: k, points, stiff: give, rig: { parent, type, L, rate, diameter } }
    mesh.flex = () => [u, f]
    f = 0
    sweep(
      path,
      (t) => {
        u = t
        return diameter * (type === 0 ? 0.214 + 0.786 * (1 - t) ** 1.19 : 0.09 + 0.91 * (1 - t) ** 1.22)
      },
      (t, j) => (hanging ? tint('556234', 0.56 + 0.26 * t + 0.19 * (j % 2)) : bark(t, j)),
      steps,
      sideCount,
    )
    return k
  }
  // One ink stroke per leaf, curved across its length, never a billboard.
  function stroke(p, end, width, w, curl, color) {
    const span = s([-sin(w), r(-0.52, 0.56), cos(w)], width)
    const q = a(m(p, end, 0.395), [0, curl, 0]),
      b = a(m(p, end, 0.73), [0, curl * 0.72, 0])
    const A = a(q, span),
      B = d(q, span),
      C = a(b, s(span, 0.49)),
      D = d(b, s(span, 0.65))
    const pigment = tint(color, r(0.69, 1.08))
    f = 0
    const first = p
    const fill = (a0, a1, a2, a3, c1, c2) => {
      const normal = unit(cross(d(a1, a0), d(a2, a0)))
      const i = api.vertex(a0, normal, c1)
      f = 0.44
      api.vertex(a1, normal, c1)
      api.vertex(a2, normal, c2)
      f = 0.73
      api.vertex(a3, normal, c2)
      api.vertex(D, normal, c2)
      f = 1
      api.vertex(end, normal, tint(c2, 1.22))
      api.index(i, i + 1, i + 2, i + 1, i + 3, i + 4, i + 4, i + 2, i + 1, i + 3, i + 5, i + 4)
      f = 0
    }
    fill(first, A, B, C, pigment, tint(color, 1.1))
  }
  const spread = willow ? 1.12 : 1
  // Direction, height of socket, horizontal reach, lift and depth in the crown.
  let forks = [
    [-0.54, 0.47, 0.269, 0.146, 0.04],
    [2.62, 0.61, 0.238, 0.164, -0.023],
    [1.16, 0.64, 0.302, 0.145, -0.052],
    [4.52, 0.76, 0.199, 0.154, 0.01],
    [0.08, 0.815, 0.232, 0.151, 0],
    [3.48, 0.904, 0.202, 0.163, -0.022],
    [1.82, 0.98, 0.099, 0.208, 0.034],
    [-1.07, 0.998, 0.121, 0.21, 0.014],
  ]
  if (!willow)
    forks = forks.map(([w, t, b, l, o]) => [
      w + r(-0.37, 0.41),
      t,
      b * r(0.72, 1.1),
      l * r(0.61, 1.27),
      o,
    ])
  for (const [j, [angle, node, b, lift, off]] of forks.entries()) {
    const root = old(node),
      heading = angle + (willow ? 0 : r(-0.18, 0.18))
    const along = (w, g, b, y = 0) => [side * h * g * cos(w), y * h, h * b * sin(w)]
    const end = a(root, along(heading, b * spread, b * spread, lift + off))
    const shoulder = a(m(root, end, 0.36), along(heading + 1.37, 0.041, 0.053, -gap * 0.52))
    const elbow = a(m(root, end, 0.72), along(heading - 1.19, 0.018, 0.023, 0.019))
    const path = curve([root, shoulder, elbow, end])
    const parent = limb(path, h * r(0.012, 0.019) * (1 - j * 0.044), -1, 0, 14, 8)
    // A short broken spur leaves air between adjacent crowns.
    if (j % 2 === 0) {
      u = 0.621
      const A = path(u),
        B = a(A, along(heading + 1.21, 0.067, 0.071, 0.041))
      stick(A, B, h * 0.005, '34342c', 0.005, 5)
      stick(B, a(B, along(heading + 0.73, 0.036, 0.025, 0.02)), 0.007, '34342c', 0.001, 4)
    }
    if (willow) {
      // Upright leaves at woody forks. Pin the spray to the same ring as its petiole.
      for (let t = 0; t < (api.small ? 6 : 12); t++) {
        u = 0.46 + (0.54 * t) / (api.small ? 6 : 12)
        const A = path(u),
          v = heading + (t % 2 ? 1 : -1) * r(0.7, 1.71),
          B = a(A, along(v, 0.082, 0.071, r(0.013, 0.069)))
        stick(A, B, 0.009, '393e26', 0.002, 4)
        const hue = pick(leafPalette)
        for (let c = 0; c < 12; c++) {
          const w = v + c * 2.41,
            L = h * r(0.038, 0.088),
            pt = m(A, B, r(0.06, 1.09))
          stroke(
            pt,
            a(pt, [L * cos(w) * 0.78, -0.83 * L, L * sin(w) * 0.78]),
            L * 0.094,
            w,
            L * 0.33,
            tint(hue, r(0.48, 1.25)),
          )
        }
      }
    }
    const n = api.small ? (willow ? 6 : 3) : willow ? 14 : 5
    const shade = pick(leafPalette)
    for (let i = 0; i < n; i++) {
      const w = heading + (i / (n - 1) - 0.5) * 3.98 + r(-0.179, 0.179),
        reach = r(0.062, 0.174) * h
      const tone = pick([shade, shade, pick(leafPalette)])
      if (willow) {
        const length = Math.min(
          end[1] - y - 0.17,
          h * (r(0.193, 0.496) + 0.051 * cos(2.94 * i) - 0.046 * (j > 5)),
        )
        const height = h * r(0.006, 0.061),
          bend = r(0.017, 0.084) * h
        const delta = r(-0.095, 0.118) * h,
          tilt = r(-0.028, 0.042) * h
        const vine = (t) => {
          const lift = height * 4 * t * (1 - t),
            R = reach * (1 - (1 - t) ** 3.65) + bend * sin(2.97 * t)
          return a(end, [
            side * R * cos(w) + delta * t * t,
            lift - length * t * t,
            R * sin(w) + tilt * t + 0.024 * t * sin(8 * t + w),
          ])
        }
        limb(vine, h * r(0.00175, 0.0033), parent, 2, 17, 4)
        const count = Math.max(14, Math.ceil(17 * (length + reach)))
        for (let k = 0; k < count; k++) {
          u = 0.051 + (0.949 * (k + r(0.05, 0.87))) / count
          const pt = vine(u),
            a0 = w + (k % 2 ? 1 : -1) * r(0.64, 1.89),
            leaf = h * r(0.046, 0.093) * (1 - 0.56 * u ** 4)
          const run = leaf * (0.74 - 0.48 * u)
          const tail = a(pt, [run * cos(a0) + 0.018 * delta, -leaf * (0.54 + 0.51 * u), run * sin(a0)])
          stroke(
            pt,
            tail,
            leaf * r(0.059, 0.093),
            a0,
            leaf * 0.114,
            tint(tone, r(0.76, 1.94) * (0.84 + u * 0.58)),
          )
        }
      } else {
        const up = h * r(-0.053, 0.118)
        const tip = a(end, [reach * cos(w) * side, up, reach * sin(w)])
        const point = curve([
          end,
          a(m(end, tip, 0.57), along(w + 0.79, 0.02, 0.024, r(0.006, 0.041))),
          tip,
        ])
        limb(point, h * r(0.0037, 0.0071), parent, 1, 8, 6)
        for (let k = 0; k < 9; k++) {
          u = 0.145 + k * 0.101
          const A = point(u),
            v = w + (k % 2 ? 1 : -1) * r(0.55, 1.41),
            B = a(A, along(v, r(0.031, 0.075), r(0.041, 0.079), r(0.011, 0.059)))
          stick(A, B, h * 0.0019, '544539', 0.001, 4)
          for (let q = 0; q < 8; q++) {
            const theta = v + q * 2.41,
              t = m(A, B, r(0.34, 1.11)),
              L = h * r(0.026, 0.067)
            const E = a(t, [L * cos(theta), L * r(-0.94, 0.29), L * sin(theta)])
            stroke(
              t,
              E,
              L * r(0.163, 0.349),
              theta,
              0.23 * L,
              tint(q % 3 ? tone : pick(leafPalette), r(0.55, 1.43)),
            )
          }
          if (flower && k % 4 === 0)
            for (let tt = 0; tt < 4; tt++) {
              const C = a(B, along(2.4 * tt, 0.013, 0.014, r(0.0, 0.016)))
              for (let p = 0; p < 5; p++) {
                const P = a(C, along(p * 1.257, 0.018, 0.017, 0.006)),
                  W = along(p * 1.257 + PI / 2, 0.008, 0.009)
                tri(C, a(P, W), d(P, W), tint(flower, 0.83), tint(flower, 1.48))
              }
            }
        }
      }
    }
  }
  use(iron)
  for (let j = 0; j < 9; j++) turf(x + 0.24 * cos(j), z + 0.205 * sin(j), r(0.12, 0.31), y)
}
