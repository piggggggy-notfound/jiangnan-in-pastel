import { mount, drive } from './limbs.mjs'
// Orthographic projection in scene metres. Each event deposits momentum only
// beside the swept stem or sprig. Different views preserve the brush's world size.
export function actuator({ id: k, points, stiff, rig }) {
  const cane = k < 13
  return {
    ...(rig ? mount(rig, points) : {}),
    k,
    points,
    stiff,
    cane,
    turn: 0,
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    sx: 0,
    sz: 0,
    f: 0,
    freq: ((cane ? 4.81 : 9.7) * (0.82 + 0.185 * (1 + Math.sin(k * 8.29)))) / Math.sqrt(stiff),
    drag: (cane ? 3.32 : 7.26) + 0.82 * Math.cos(k * 3.52),
  }
}
export function strike(list, queue, t, project, az, dx, dy, strength) {
  const angle = Math.abs(dx) + Math.abs(dy) < 0.0001 ? -0.72 : Math.atan2(dy, dx)
  const sign = dx === 0 && dy === 0 ? -1 : 1
  const along = sign * Math.cos(angle),
    deep = sign * Math.sin(angle)
  const sx = Math.cos(az) * along + Math.sin(az) * deep,
    sz = -Math.sin(az) * along + Math.cos(az) * deep
  for (const b of list) {
    let dist = 1e3,
      ratio = 0,
      prev
    for (const [i, p] of b.points.entries()) {
      const u = b.cane ? 0.107 + 0.087 * i : b.rig ? i / 6 : 1
      const [x, y] = project(p, b.sx * u * u, b.sz * u * u)
      let x0 = x,
        y0 = y
      if ((b.cane || b.rig) && prev) {
        const h = x - prev[0],
          v = y - prev[1],
          a = Math.max(0, Math.min(1, -(prev[0] * h + prev[1] * v) / (h * h + v * v + 0.000001)))
        x0 = prev[0] + h * a
        y0 = prev[1] + v * a
      }
      const d = Math.hypot(x0, y0)
      if (d < dist) {
        dist = d
        ratio = u
      }
      prev = [x, y]
    }
    const radius = b.rig
      ? b.rig.type === 0
        ? 0.47
        : 0.45 + 0.18 * ratio
      : b.cane
        ? 0.49 + 0.63 * ratio
        : b.k < 22
          ? 0.345
          : b.k >= 30
            ? 0.956
            : b.k === 24
              ? 0.61
              : 0.535
    const q = dist / radius
    if (q >= 1.05) continue
    const weight = Math.exp(-3.24 * q * q) * (1 - Math.pow(q / 1.05, 4))
    const time =
      t + 0.007 + (0.312 * q * q + 0.045 * q) * (b.cane ? 1 : 0.57) + 0.017 * (1 + Math.sin(b.k * 4.31))
    const power =
      strength * weight * (b.rig ? 0.16 + 0.94 * ratio : 1) * (0.95 + 0.16 * Math.cos(b.k * 3.71))
    queue.push({ time, b, x: sx * power, z: sz * power })
    if (b.rig && b.rig.parent >= 0) {
      const parent = list.find((p) => p.k === b.rig.parent)
      if (parent)
        queue.push({ time: time + 0.046, b: parent, x: sx * power * 0.112, z: sz * power * 0.112 })
    }
  }
}
export function step(list, queue, t, dt) {
  for (let i = queue.length - 1; i >= 0; i--) {
    const it = queue[i]
    if (it.time > t) continue
    const b = it.b,
      gain = b.rig ? b.rig.rate * (b.rig.type === 0 ? 0.97 : 1.81) : b.cane ? 5.1 : 8.4
    b.vx += it.x * gain
    b.vz += it.z * gain
    const scale = Math.min(1, (b.cane ? 8.35 : 10.2) / (Math.hypot(b.vx, b.vz) || 1))
    b.vx *= scale
    b.vz *= scale
    b.f = Math.min(1, b.f + Math.hypot(it.x, it.z) * 0.85)
    queue.splice(i, 1)
  }
  const map = (list.byKey ??= new Map(list.map((b) => [b.k, b])))
  for (const b of list) {
    const k = b.k,
      w = b.freq,
      phase = k * 2.39996
    b.f *= Math.exp(-(b.cane ? 2.43 : 3.8) * dt)
    if (b.rig) {
      drive(b, map, t, dt)
      continue
    }
    const px = t * (1.08 + 0.34 * Math.sin(k * 3.11 + 1.4)) + phase
    const pz = t * (1.32 + 0.47 * Math.sin(k * 1.13)) + phase * 1.39
    const forceX = 0.026 * Math.sin(px) + 0.009 * Math.sin(2.31 * pz)
    const forceZ = 0.053 * Math.sin(pz) + 0.019 * Math.cos(px * 1.61 + phase)
    b.vx += dt * (w * w * (forceX - b.x) - b.drag * b.vx)
    b.vz += dt * (w * w * (forceZ - b.z) - b.drag * b.vz)
    b.x += b.vx * dt
    b.z += b.vz * dt
    b.sx = b.cane ? 0.413 * Math.tanh(b.x * 1.98) : Math.tanh(b.x * 1.48) * b.stiff
    b.sz = b.cane ? 1.18 * Math.tanh(b.z * 0.96) : Math.tanh(b.z * 1.48) * b.stiff
  }
}
