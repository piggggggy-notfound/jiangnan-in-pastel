// Orthographic sky visibility, evaluated once when the scene is assembled.
// Store contact values on vertices, or in the shore channel on the river.
export function skylight(groups, radius = 0, centre = null) {
  const scale = 15,
    half = radius ? Math.ceil(scale * radius) : 100,
    N = 2 * half
  const x0 = half - (centre?.x || 0) * scale,
    z0 = half - (centre?.z || 0) * scale
  const height = new Float32Array(N * N)
  for (const g of groups) {
    if (g.wind || g.boat || g.turn || g.name === 'Pond' || g.name === 'Ground') continue
    const P = g.p,
      I = g.idx
    for (let j = 0; j < I.length; j += 3) {
      const i = I[j] * 3,
        k = I[j + 1] * 3,
        l = I[j + 2] * 3
      const x = x0 + P[i] * scale,
        z = z0 + P[i + 2] * scale,
        y = P[i + 1]
      const u = (P[k] - P[i]) * scale,
        v = (P[k + 2] - P[i + 2]) * scale,
        a = (P[l] - P[i]) * scale,
        b = (P[l + 2] - P[i + 2]) * scale
      const det = u * b - v * a
      if (Math.abs(det) < 0.002) continue
      const loX = Math.max(0, Math.floor(x + Math.min(0, u, a))),
        hiX = Math.min(N - 1, Math.ceil(x + Math.max(0, u, a)))
      const loZ = Math.max(0, Math.floor(z + Math.min(0, v, b))),
        hiZ = Math.min(N - 1, Math.ceil(z + Math.max(0, v, b)))
      for (let xx = loX; xx <= hiX; xx++)
        for (let zz = loZ; zz <= hiZ; zz++) {
          const p = ((xx - x) * b - a * (zz - z)) / det,
            q = ((zz - z) * u - v * (xx - x)) / det
          if (p >= 0 && q >= 0 && p + q <= 1) {
            const index = zz * N + xx
            height[index] = Math.max(height[index], y + p * (P[k + 1] - y) + q * (P[l + 1] - y))
          }
        }
    }
  }
  const kernel = []
  for (let i = 0; i < 32; i++) {
    const theta = i * 2.399963,
      r = 0.104 + 0.984 * (i / 31) ** 1.67
    kernel.push([
      N * Math.round(scale * r * Math.sin(theta)) + Math.round(scale * r * Math.cos(theta)),
      r,
    ])
  }
  for (const g of groups) {
    if (g.wind || g.boat || g.turn || g.name === 'Ground') continue
    const pond = g.name === 'Pond'
    for (let i = 0; i < g.p.length; i += 3) {
      const x = Math.round(x0 + g.p[i] * scale),
        z = Math.round(z0 + g.p[i + 2] * scale)
      const index = x + z * N,
        y = g.p[i + 1] + 0.035
      let blocked = 0
      for (let j = 0; j < kernel.length; j++) {
        const point = kernel[j],
          h = height[index + point[0]] - y
        if (h > 0.0) blocked += Math.min(1, h / (point[1] * 0.924))
      }
      const ao = blocked / kernel.length
      if (pond) {
        const k = (i * 2) / 3 + 1
        g.uv[k] = Math.min(0.977, 0.976 * ao + g.uv[k] * 0.47)
      } else {
        const factor = 1 - (g.name === 'Stone' ? 0.592 : 0.438) * ao
        for (let j = 0; j < 3; j++) g.c[i + j] *= factor
      }
    }
  }
}
