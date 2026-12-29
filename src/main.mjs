import * as T from 'three'
import { actuator, strike, step } from './wind.mjs'
import { objects, info } from './shared.mjs'
import { views } from './views.mjs'
import { splats } from './garden.mjs'
import { voyage } from './ferry.mjs'
import { atelier } from './paper.mjs'
import { vertex, fragment, helpers, turnFn } from './wash.mjs'
const $ = (id) => document.getElementById(id),
  pi = Math.PI
const canvas = $('view')
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'default',
  alpha: true,
})
const touch = matchMedia('(pointer:coarse)').matches
renderer.shadowMap.enabled = true
renderer.shadowMap.autoUpdate = false
renderer.shadowMap.type = T.PCFShadowMap
renderer.setClearColor(0xf9f5ea)
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-7, 7, 7, -7, 0.1, 70)
const key = new T.DirectionalLight(new T.Color(1, 0.871, 0.687), 1.08 * pi)
key.position.set(8, 5.45, -8.05).multiplyScalar(1.6)
key.castShadow = true
const paint = atelier(renderer),
  boats = [],
  wake = [new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0)],
  speeds = new T.Vector2()
let side = Math.min(touch ? 1536 : 2048, renderer.capabilities.maxTextureSize)
key.shadow.mapSize.set(side, side)
Object.assign(key.shadow.camera, { left: -7.45, right: 7.45, top: 9, bottom: -6, near: 1, far: 39 })
key.shadow.camera.updateProjectionMatrix()
key.shadow.normalBias = 0.009
key.shadow.bias = -0.000085
key.shadow.radius = 1.15
const fill = new T.DirectionalLight(0xd9e4ff, 0.44 * pi)
fill.position.set(-2.1, 6.8, 3.7)
const hemi = new T.HemisphereLight(0xe2eaff, 0xc9bcc2, 0.465 * pi)
scene.add(key, fill, hemi)
const names = [
  'Timber',
  'Plaster',
  'Stone',
  'Kiln',
  'Paper',
  'Roof',
  'Garden',
  'Ground',
  'Cloth',
  'Bamboo',
  'Potted',
]
const motors = [],
  clock = { value: 0 }
const pulse = { value: new T.Vector3(0, 0, -99) },
  items = [],
  spins = [],
  work = new T.Vector3(),
  cast = new T.Raycaster()

const aim = new T.Vector3(),
  impulses = []
let isWater = false,
  az = 0,
  el = 0,
  size = 0
const printed = fragment
function register(m, bindings, depth) {
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, bindings)
    shader.vertexShader =
      turnFn +
      '\nuniform vec3 attach,hinge,reach,recoil,carried,drifted;uniform float seconds,seq,flutter;uniform int kind;uniform vec2 sway;varying vec3 coord; varying vec2 fibre; varying vec3 face;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertex)
    if (!depth) {
      shader.fragmentShader =
        'uniform bool china; uniform vec4 skiff0,skiff1;uniform vec2 speeds;uniform int kind;uniform float seconds;uniform vec3 pulse; varying vec3 coord; varying vec2 fibre;varying vec3 face;\n' +
        helpers +
        '\n' +
        shader.fragmentShader
          .replace('#include <color_fragment>', '#include <color_fragment>\n' + printed)
          .replace(
            '#include <lights_lambert_pars_fragment>',
            T.ShaderChunk.lights_lambert_pars_fragment.replace(
              'vec3 irradiance = dotNL * directLight.color;',
              `
    if(kind==14||kind==9||kind==6||kind==8||kind==10||kind==11)dotNL=.37+.63*abs(dot(geometryNormal,directLight.direction));
    if(kind==1)dotNL*=1.06;
    vec3 irradiance = dotNL * directLight.color;`,
            ),
          )
    }
  }
  m.customProgramCacheKey = () => 'wind' + (depth ? 'Depth' : 'Color')
}
function install(g, id) {
  const local = !g.pigment
  const wakes = wake,
    velocity = speeds
  renderer.shadowMap.needsUpdate = true
  const geometry = new T.BufferGeometry()
  const attr = (a, n) =>
    ArrayBuffer.isView(a) ? new T.BufferAttribute(a, n) : new T.Float32BufferAttribute(a, n)
  geometry.setAttribute('position', attr(g.p, 3))
  geometry.setAttribute('normal', attr(g.n, 3))
  geometry.setAttribute('color', attr(g.c, 3))
  if (g.uv.length) geometry.setAttribute('uv', attr(g.uv, 2))
  geometry.setIndex(ArrayBuffer.isView(g.idx) ? attr(g.idx, 1) : g.idx)
  if (g.bounds) {
    const [a, b, c, x, y, z] = g.bounds
    geometry.boundingBox = new T.Box3(new T.Vector3(a, b, c), new T.Vector3(x, y, z))
    geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new T.Sphere())
  } else {
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
  }
  const bamboo = g.name.startsWith('Bamboo'),
    kind = g.boat
      ? 15
      : g.wind?.rig
        ? 14
        : bamboo
          ? 9
          : g.name.startsWith('Sprig_')
            ? 10
            : g.name.startsWith('Twig_')
              ? 11
              : g.name === 'Pond'
                ? 12
                : g.turn
                  ? 3
                  : g.name === 'Ground' && id !== 0
                    ? 13
                    : names.indexOf(g.name)
  if (kind < 0) throw Error(g.name)
  if (kind === 12) isWater = true
  if (g.shadowOnly) {
    const mat = new T.ShadowMaterial({ color: 0x463621, opacity: 0.18, side: T.DoubleSide })
    const m = new T.Mesh(geometry, mat)
    m.receiveShadow = true
    scene.add(m)
    items.push(m)
    return m
  }
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  if (kind === 13 && !local) {
    mat.transparent = true
    mat.depthWrite = false
    mat.forceSinglePass = true
    // Shrink the 140 m ground quad to its visible, shaded area.
    const pos = geometry.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      pos.setX(i, clamp(pos.getX(i), -6.22, 6.22))
      pos.setZ(i, clamp(pos.getZ(i), -6.22, 6.22))
    }
  }
  mat.shadowSide = T.DoubleSide
  const mesh = new T.Mesh(geometry, mat)
  const bend = new T.Vector2(),
    flutter = { value: 0 },
    k = g.wind?.id ?? 0
  const bindings = {
    pulse,
    china: { value: local },
    skiff0: { value: wakes[0] },
    skiff1: { value: wakes[1] },
    speeds: { value: velocity },
    seconds: clock,
    seq: { value: k },
    sway: { value: bend },
    flutter,
    kind: { value: kind },
  }
  for (let name of ['attach', 'hinge', 'reach', 'recoil', 'carried', 'drifted'])
    bindings[name] = { value: new T.Vector3() }
  if (g.wind?.rig) {
    bindings.attach.value.fromArray(g.wind.points[0])
    bindings.hinge.value.fromArray(g.wind.points[3])
  }

  mesh.userData.binding = bindings
  register(mat, bindings, false)
  mesh.castShadow = kind !== 7 && kind !== 13
  mesh.receiveShadow = true
  mesh.name = g.name
  if (kind === 14 || bamboo || kind === 8 || kind === 6 || kind === 10 || kind === 11 || kind === 12) {
    const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
    register(depth, bindings, true)
    mesh.customDepthMaterial = depth
  }
  if (g.wind) {
    mesh.userData.motor = Object.assign(actuator(g.wind), { binding: bindings, sway: bend, flutter })
    motors.push(mesh.userData.motor)
    motors.byKey = null
    geometry.boundingSphere.radius += 2
  }
  if (g.boat) {
    const o = g.boat
    geometry.translate(-o.x, -0.13, -o.z)
    const fleet = boats
    fleet.push({ ...o, mesh, travel: o.phase, boost: 0, at: new T.Vector3(o.x, 0.31, o.z) })
  }
  if (g.turn) spins.push({ mesh, p: new T.Vector3(...g.turn.slice(0, 3)), speed: g.turn[3] })
  items.push(mesh)
  scene.add(mesh)
  return mesh
}

const fingers = new Map()
function clearScene() {
  for (let mesh of items) {
    mesh.removeFromParent()
    mesh.geometry.dispose()
    mesh.material.dispose()
    mesh.customDepthMaterial?.dispose()
  }
  motors.byKey = null
  boats.length = 0
  for (const v of wake) v.set(0, 0, 0, 0)
  speeds.set(0, 0)
  items.length = spins.length = impulses.length = motors.length = 0
  isWater = false
  pulse.value.set(0, 0, -99)
  clock.value = 0
}

function blow(x, y, dx, dy, strength) {
  if (isWater) {
    cast.setFromCamera({ x: (2 * x) / innerWidth - 1, y: 1 - (2 * y) / innerHeight }, cam)
    cast.ray.at((0.038 - cast.ray.origin.y) / cast.ray.direction.y, work)
    pulse.value.set(work.x, work.z, clock.value)
  }
  const scale = (cam.right - cam.left) / innerWidth
  const project = ([px, py, pz], ox, oz) => {
    const pt = work.set(px + ox, py, pz + oz).project(cam)
    return [
      ((pt.x * 0.5 + 0.5) * innerWidth - x) * scale,
      ((0.5 - pt.y * 0.5) * innerHeight - y) * scale,
    ]
  }
  const gain = strength ?? Math.min(0.49, Math.hypot(dx, dy) * scale * 1.13)
  strike(motors, impulses, clock.value, project, az, dx, dy, gain)
  for (let f of boats) {
    const x = Math.cos(f.heading ?? f.rot),
      z = -Math.sin(f.heading ?? f.rot)
    for (let i = -2; i <= 2; i++) {
      if (
        Math.hypot(...project([f.at.x + x * i * f.w * 0.18, 0.31, f.at.z + z * i * f.w * 0.18], 0, 0)) <
        0.61
      ) {
        f.boost = Math.min(1.83, f.boost + gain * 1.73)
        break
      }
    }
  }
}
function gust() {
  let best = 1e6,
    spot
  const hasTree = motors.some((b) => b.rig && b.k >= 30)
  for (let b of motors)
    if (!hasTree || b.rig?.type > 0)
      for (let p of b.points.slice(b.rig ? 4 : 0)) {
        const dist = work.fromArray(p).distanceTo(aim)
        if (dist < best) {
          best = dist
          spot = p
        }
      }
  if (!spot) return
  const p = work.fromArray(spot).project(cam)
  blow((p.x * 0.5 + 0.5) * innerWidth, (0.5 - p.y * 0.5) * innerHeight, -1, 0.15, 1.99)
}
function advanceBoats(dt, boats, wake, speeds) {
  for (const [i, f] of boats.entries()) {
    const { x, z, heading, roll, pitch, heave, v } = voyage(f, dt, clock.value)
    f.heading = heading
    f.mesh.userData.backward = Math.cos(f.travel) < 0
    f.mesh.rotation.set(roll, heading - f.rot, pitch, 'YXZ')
    f.mesh.position.set(x, 0.13 + heave, z)
    f.at.set(x, 0.31, z)
    wake[i].set(x, z, heading, f.w)
    speeds.setComponent(i, v)
  }
}
function spring(dt) {
  clock.value += dt
  step(motors, impulses, clock.value, dt)
  for (const b of motors) {
    b.sway.set(b.sx, b.sz)
    b.flutter.value = b.f
    if (b.rig) {
      const o = b.binding
      o.reach.value.fromArray(b.bend)
      o.recoil.value.fromArray(b.lag)
      o.carried.value.fromArray(b.carry)
      o.drifted.value.fromArray(b.jump)
    }
  }
}

const clamp = T.MathUtils.clamp
let current = 0,
  medium = 'pastel',
  span = 1,
  previous = 0,
  lastShadow = -1
renderer.debug.onShaderError = (gl, program, v, f) => {
  console.error(gl.getProgramInfoLog(program), gl.getShaderInfoLog(v), gl.getShaderInfoLog(f))
  $('error').hidden = false
}
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2200000 / (innerWidth * innerHeight))))
  renderer.setSize(innerWidth, innerHeight, false)
}
function reset() {
  az = Math.PI / 5
  el = 0.55
  size = span
}
function pose() {
  const margin = innerHeight < 500 ? 108 : 210
  const unit = size / Math.max(90, Math.min(innerWidth * 0.965, innerHeight - margin))
  const w = (innerWidth * unit) / 2,
    h = (innerHeight * unit) / 2
  Object.assign(cam, { left: -w, right: w, top: h, bottom: -h })
  cam.position
    .set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
    .multiplyScalar(21)
    .add(aim)
  cam.lookAt(aim)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}
function style(name) {
  medium = name
  for (const p of ['pastel', 'ink']) $(p).setAttribute('aria-pressed', String(p === medium))
  $('seal').textContent = medium === 'pastel' ? '粉彩' : '水墨'
  const url = '#s' + views[current].id + '-' + medium
  if (location.hash !== url)
    try {
      history.replaceState(null, '', url)
    } catch {}
}
function show(index) {
  current = (index + views.length) % views.length
  const { id, city, name, en } = views[current]
  clearScene()
  fingers.clear()
  const groups = objects(id)
  const meta = info(id, groups)
  key.position
    .set(...(id === 0 ? [8, 5.45, -8] : [5, 8, 3]))
    .normalize()
    .multiplyScalar(18)
  key.intensity = (id === 0 ? 1.08 : 0.97) * pi
  fill.intensity = (id === 0 ? 0.44 : 0.32) * pi
  for (const g of groups) install(g, id)
  if (id === 0) {
    const leaves = splats()
    scene.add(leaves)
    items.push(leaves)
  }
  aim.fromArray(meta.centre)
  span = meta.span
  reset()
  pose()
  advanceBoats(0, boats, wake, speeds)
  $('places').selectedIndex = current
  $('count').textContent = String(current + 1).padStart(2, '0') + ' / 11　' + en
  $('hint').textContent = '拖动旋转 · 双指或滚轮缩放 · ' + (boats.length ? '轻点催舟' : '轻点拂风')
  document.title = city + ' · ' + name + ' | ' + en + ' · 江南十一景'
  style(medium)
  renderer.shadowMap.needsUpdate = true
  paint(scene, cam, medium)
}
function route() {
  const match = location.hash.match(/^#s(\d+)(?:-(pastel|ink))?$/)
  medium = match?.[2] || 'pastel'
  const index = match ? views.findIndex((v) => v.id === Number(match[1])) : 0
  show(Math.max(0, index))
}
function zoom(f) {
  size = clamp(size * f, span * 0.35, span * 1.55)
}
const gap = () => {
  const [a, b] = Array.from(fingers.values())
  return Math.max(2, Math.hypot(a.x - b.x, a.y - b.y))
}
canvas.onpointerdown = (e) => {
  if (e.button !== 0) return
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0 })
  if (fingers.size > 1) for (const p of fingers.values()) p.moved = 10
}
canvas.onpointermove = (e) => {
  const p = fingers.get(e.pointerId)
  if (!p) return
  const x = e.clientX,
    y = e.clientY,
    dx = x - p.x,
    dy = y - p.y
  const before = fingers.size === 2 ? gap() : 0
  p.x = x
  p.y = y
  p.moved += Math.hypot(dx, dy)
  if (before) {
    zoom(before / gap())
    return
  }
  if (e.shiftKey) {
    blow(x, y, dx, dy)
    return
  }
  az -= dx * 0.008
  el = clamp(el + dy * 0.005, 0.12, 1.38)
}
canvas.onpointerup = (e) => {
  const p = fingers.get(e.pointerId)
  if (p && p.moved < 6) blow(p.x, p.y, 0, 0, 1.35)
  fingers.delete(e.pointerId)
}
canvas.onlostpointercapture = canvas.onpointercancel = (e) => fingers.delete(e.pointerId)
canvas.onwheel = (e) => {
  e.preventDefault()
  zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0016))
}
for (const { city, name } of views) $('places').add(new Option(city + ' · ' + name))
$('places').onchange = () => show($('places').selectedIndex)
$('next').onclick = () => show(current + 1)
$('prev').onclick = () => show(current - 1)
$('reset').onclick = reset
$('wind').onclick = gust
for (const name of ['pastel', 'ink']) $(name).onclick = () => style(name)
addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target === $('places')) return
  if (e.key === 'ArrowRight') show(current + 1)
  if (e.key === 'ArrowLeft') show(current - 1)
  if (e.key.toLowerCase() === 'r') reset()
})
function frame(now) {
  requestAnimationFrame(frame)
  if (document.hidden || renderer.getContext().isContextLost() || now - previous < 31) return
  let dt = Math.min(0.06, (now - previous) / 1000)
  previous = now
  advanceBoats(dt, boats, wake, speeds)
  while (dt > 1e-6) {
    const t = Math.min(0.00833, dt)
    spring(t)
    dt -= t
  }
  for (const { mesh, p, speed } of spins) {
    mesh.rotation.z = speed * clock.value
    mesh.position.copy(p).sub(work.copy(p).applyQuaternion(mesh.quaternion))
  }
  pose()
  if (now - lastShadow > 82) {
    renderer.shadowMap.needsUpdate = true
    lastShadow = now
  }
  paint(scene, cam, medium, null, fingers.size > 0)
}
addEventListener('resize', resize)
addEventListener('hashchange', route)
canvas.addEventListener('webglcontextrestored', () => {
  resize()
  show(current)
})
resize()
route()
requestAnimationFrame(frame)
