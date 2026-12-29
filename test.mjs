import assert from 'node:assert/strict'
import { objects, info } from './src/shared.mjs'
import { views } from './src/views.mjs'
import { voyage } from './src/ferry.mjs'
import { actuator, step } from './src/wind.mjs'
assert.equal(views.length, 11)
assert.equal(new Set(views.map((v) => v.id)).size, 11)
for (const { id, city } of views) {
  const groups = objects(id)
  const meta = info(id, groups)
  assert(meta.centre.every(Number.isFinite) && meta.span > 0)
  const motions = []
  for (const g of groups) {
    assert.equal(g.p.length, g.n.length)
    assert.equal(g.p.length, g.c.length)
    assert(!g.uv.length || g.uv.length * 3 === g.p.length * 2)
    assert.equal(g.idx.length % 3, 0)
    assert(g.idx.every((i) => Number.isInteger(i) && i >= 0 && 3 * i < g.p.length))
    for (const attr of [g.p, g.n, g.c, g.uv]) assert(attr.every(Number.isFinite))
    if (g.wind) motions.push(actuator(g.wind))
    if (g.boat) {
      const boat = { ...g.boat, boost: 1, travel: g.boat.phase }
      for (let i = 0; i < 120; i++)
        assert(Object.values(voyage(boat, 1 / 30, i / 30)).every(Number.isFinite))
    }
  }
  assert(motions.length)
  for (let i = 1; i < 13; i++) step(motions, [], i / 120, 1 / 120)
  assert(motions.every((m) => [m.sx, m.sz, m.f, ...(m.bend || [])].every(Number.isFinite)))
  assert.equal(Object.keys(meta.boats).length > 0, [20, 21, 22, 24, 25, 27].includes(id))
  if (id === 24) assert(Object.keys(meta.spins).length)
  console.log(city, groups.length, 'meshes')
}
