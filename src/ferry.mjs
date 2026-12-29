// Travel is bounded by a channel surveyed for each craft, including its oar.
export function voyage(f, h, time) {
  f.boost *= Math.exp(-1.66 * h)
  const rate = f.rate + f.boost
  f.travel += h * rate
  const t = f.travel,
    phi = time * 1.83 + f.phase
  const surge = f.range * Math.sin(t),
    sway = 0.042 * Math.sin(t * 2 + 0.24)
  const yaw = f.rot
  const heading = yaw + 0.044 * Math.sin(t * 2.5) + 0.014 * Math.sin(phi)
  const x = f.x + surge * Math.cos(f.rot) + sway * Math.sin(yaw)
  const z = f.z - surge * Math.sin(f.rot) + sway * Math.cos(yaw)
  const roll = (0.033 + 0.026 * f.boost) * Math.sin(phi * 1.37),
    pitch = 0.018 * Math.sin(phi * 0.81)
  const heave = 0.011 * Math.sin(phi) + 0.004 * Math.cos(phi * 1.9) - 0.012
  const v = f.range * Math.cos(t) * rate
  return { x, z, heading, roll, pitch, heave, v }
}
