// Procedural Gaussian ellipsoids, projected by the orthographic camera.
// Splat covariance on the screen = (R * axes) * transpose(R * axes).
import * as T from 'three'
export function splats() {
  let seed = 1321
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  const origins = [],
    scales = [],
    pigment = []
  for (let i = 0; i < 145; i++) {
    const lane = i < 64
    const x = lane ? 2.91 + rand() * 1.28 : (rand() - 0.5) * 8.25
    const z = lane ? -2.61 + rand() * 5.67 : rand() > 0.35 ? 3.58 + rand() * 1.37 : -2.62 - rand() * 0.91
    if (!lane && Math.abs(x) < 1.42) continue
    const green = (lane && rand() > 0.23) || (Math.abs(x) > 2.62 && rand() < 0.4)
    const col = new T.Color(green ? 0x898744 : 0xa58d62)
    const count = green ? 23 : 8
    for (let j = 0; j < count; j++) {
      let b = rand(),
        w = 0.024 + b * b * (green ? 0.088 : 0.16)
      origins.push(
        x + (rand() - 0.5) * 0.7,
        0.012 + rand() * (green ? 0.063 : 0.012),
        z + (rand() - 0.5) * 0.74,
      )
      scales.push(w, 0.005 + w * (green ? 0.29 : 0.08), w * (0.4 + rand() * 0.49), rand() * 6.283)
      let v = 0.54 + rand() * 0.67
      pigment.push(col.r * v, col.g * v, col.b * v, green ? 0.28 + rand() * 0.34 : 0.13 + rand() * 0.19)
    }
  }
  g.setAttribute('origin', new T.InstancedBufferAttribute(new Float32Array(origins), 3))
  g.setAttribute('axes', new T.InstancedBufferAttribute(new Float32Array(scales), 4))
  g.setAttribute('dye', new T.InstancedBufferAttribute(new Float32Array(pigment), 4))
  g.instanceCount = origins.length / 3
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    vertexShader: `
 attribute vec3 origin; attribute vec4 axes; attribute vec4 dye;
 varying vec4 colorant; varying vec2 local;
 void main(){
   float c=cos(axes.w),s=sin(axes.w);
   mat3 F=mat3(modelViewMatrix)*mat3(vec3(c,0.,s)*axes.x,vec3(0.,axes.y,0.),vec3(-s,0.,c)*axes.z);
   vec3 U=vec3(F[0].x,F[1].x,F[2].x),V=vec3(F[0].y,F[1].y,F[2].y);
   float L=sqrt(dot(U,U)+.000002),K=dot(U,V)/L,M=sqrt(max(.000002,dot(V,V)-K*K));
   vec4 view=modelViewMatrix*vec4(origin,1.);
   local=position.xy*2.68;
   view.xy+=vec2(L*local.x,K*local.x+M*local.y);
   gl_Position=projectionMatrix*view;
   colorant=dye;
 }`,
    fragmentShader: `
 varying vec4 colorant; varying vec2 local;
 void main(){
  float a=colorant.a*exp(-.5*dot(local,local));
  if(a<.008)discard;
  gl_FragColor=vec4(colorant.rgb,a);
  #include <colorspace_fragment>
 }`,
  })
  const mesh = new T.Mesh(g, mat)
  mesh.name = 'Moss_splats'
  mesh.frustumCulled = false
  return mesh
}
