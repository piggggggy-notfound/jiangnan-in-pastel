import { teaHouse } from './model.mjs'
import { build } from './craft.mjs'
export function objects(id) {
  return id === 0 ? teaHouse() : build(id)
}
export function info(id, groups) {
  const az = Math.PI / 4,
    el = Math.asin(1 / Math.sqrt(3)),
    C = Math.cos(az),
    S = Math.sin(az),
    D = Math.cos(el),
    F = Math.sin(el)
  let x0 = 1e4,
    x1 = -1e4,
    y0 = 1e4,
    y1 = -1e4,
    minX = 1e4,
    maxX = -1e4,
    minZ = 1e4,
    maxZ = -1e4,
    H = 0
  let sites = {},
    spins = {},
    boats = {}
  const anchors = []
  for (const g of groups) {
    if (g.name === 'Ground') continue
    if (g.wind) {
      sites[g.name] = [g.wind.id, g.wind.stiff, g.wind.points, g.wind.rig || null]
      anchors.push(g.wind)
    }
    if (g.boat) boats[g.name] = g.boat
    if (g.turn) spins[g.name] = g.turn
    for (let i = 0; i < g.p.length; i += 3) {
      const x = g.p[i],
        y = g.p[i + 1],
        z = g.p[i + 2],
        px = x * C - z * S,
        py = y * D - (x * S + z * C) * F
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minZ = Math.min(minZ, z)
      maxZ = Math.max(maxZ, z)
      H = Math.max(H, y)
      x0 = Math.min(px, x0)
      x1 = Math.max(px, x1)
      y0 = Math.min(py, y0)
      y1 = Math.max(py, y1)
    }
  }
  if (!anchors.length) throw Error('Missing interactive flora ' + id)
  const centre = [(minX + maxX) / 2, 0, (minZ + maxZ) / 2],
    gap = (x0 + x1) / 2 - (centre[0] * C - centre[2] * S)
  centre[0] += C * gap
  centre[2] -= S * gap
  centre[1] = ((y0 + y1) * 0.5 + (centre[0] * S + centre[2] * C) * F) / D
  const span = Math.max(y1 - y0, x1 - x0) * 1.166
  const hero =
    anchors.filter((o) => o.rig?.type > 0).sort((a, b) => b.rig.L - a.rig.L)[0] ||
    anchors.filter((o) => o.id !== 24).sort((a, b) => b.stiff - a.stiff)[0]
  const q = hero.points[Math.floor(hero.points.length * 0.61)]
  const details =
    id === 0
      ? [
          [-1.97, 0.948, 3.367, -0.2, 0.242, 2.37],
          [-1.29, 4.193, 2.285, 0.298, 0.212, 2.53],
          [3.35, 1.86, 0.466, 0.955, 0.26, 3.87],
          [1.84, 1.023, 3.16, 0.185, 0.321, 2.49],
        ]
      : [
          [centre[0], H * 0.291, Math.max(0.65, maxZ * 0.46), 0.246, 0.34, span * 0.61],
          [...q, 0.934, 0.393, span * 0.404],
          [centre[0], H * 0.44, centre[2], -2.66, 0.542, span * 0.87],
        ]
  return { centre, span, sites, boats, spins, details, h: H }
}
