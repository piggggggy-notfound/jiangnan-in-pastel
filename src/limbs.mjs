// Angles in radians. A fork transfers its actual end frame to its children.
// Slender sprays carry a second damped hinge and lose energy at the tip.
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const sub = (a, b) => a.map((v, i) => v - b[i])
const scale = (p, d) => p.map((v) => v * d)
const unit = (p) => scale(p, 1 / Math.max(0.0001, Math.hypot(...p)))
export function rotate(p, v) {
  const t = Math.hypot(...v)
  if (t < 1e-7) return p
  const n = scale(v, 1 / t),
    q = cross(n, p),
    r = cross(n, q)
  return p.map((a, i) => a + Math.sin(t) * q[i] + (1 - Math.cos(t)) * r[i])
}
export function mount(rig, points) {
  const start = points[0],
    end = points[6],
    middle = points[3]
  return {
    rig,
    start,
    end,
    middle,
    axis: unit(sub(end, start)),
    lower: unit(sub(end, middle)),
    arm: sub(end, start),
    bend: [0, 0, 0],
    lag: [0, 0, 0],
    jump: [0, 0, 0],
    carry: [0, 0, 0],
    tx: 0,
    tz: 0,
    ux: 0,
    uz: 0,
  }
}
export function drive(b, map, t, dt) {
  const { k, rig, stiff } = b,
    f = rig.rate,
    branch = rig.type === 0,
    drop = rig.type === 2
  const parent = map.get(rig.parent)
  const phase = b.start[0] * 0.94 - b.start[2] * 0.64 + 0.12 * k
  const field = 0.098 * Math.sin(t * 1.363 - phase) + 0.049 * Math.sin(t * 2.8 + k * 1.027)
  const side = 0.061 * Math.sin(t * 1.09 + phase) + 0.02 * Math.cos(t * 3.2 + k * 0.49)
  const follow = parent?.vx || 0,
    followZ = parent?.vz || 0
  const drag = (branch ? 0.73 : drop ? 0.586 : 0.816) * f
  b.vx += (f * f * (field - b.x) - drag * b.vx - 1.51 * follow) * dt
  b.vz += (f * f * (side - b.z) - drag * b.vz - 1.51 * followZ) * dt
  b.x += b.vx * dt
  b.z += b.vz * dt
  const second = f * (drop ? 1.48 : 1.81)
  b.ux += (second * second * (b.x - b.tx) - second * 0.86 * b.ux) * dt
  b.uz += (second * second * (b.z - b.tz) - second * 0.86 * b.uz) * dt
  b.tx += b.ux * dt
  b.tz += b.uz * dt
  const force = [Math.tanh(b.x), 0, Math.tanh(b.z)]
  b.bend = scale(cross(b.axis, force), stiff)
  if (!branch) b.lag = scale(cross(b.lower, [Math.tanh(b.tx), 0, Math.tanh(b.tz)]), stiff * 0.84)
  if (parent) {
    b.carry = parent.bend
    b.jump = parent.tip
  }
  b.tip = sub(rotate(b.arm, b.bend), b.arm)
  b.sx = b.tip[0] + b.jump[0]
  b.sz = b.tip[2] + b.jump[2]
}
