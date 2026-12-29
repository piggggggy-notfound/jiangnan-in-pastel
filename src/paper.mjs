import * as T from 'three'
import { paper } from './wash.mjs'
import { colourPlate } from './travelling-ink.mjs'
export function atelier(renderer) {
  const screen = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const buffer = new T.WebGLRenderTarget(1, 1, { samples: 2, depthBuffer: true })
  // Keep the final paper pass at screen resolution. Reuse a smaller
  // depth/colour target while dragging, without resizing the canvas.
  const drag = new T.WebGLRenderTarget(1, 1, { samples: 0, depthBuffer: true })
  const pixel = new T.Vector2(),
    screenSize = new T.Vector2()
  const make = (fragmentShader) =>
    new T.ShaderMaterial({
      vertexShader: 'varying vec2 st0;void main(){st0=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      uniforms: { sheet: { value: buffer.texture }, px0: { value: pixel } },
    })
  const ink = make(paper),
    media = { pastel: make(colourPlate) }
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), ink)
  screen.add(plane)
  return (scene, camera, medium, rect = null, moving = false) => {
    plane.material = medium === 'ink' ? ink : media[medium]
    if (rect)
      screenSize.set(
        Math.ceil(rect.w * renderer.getPixelRatio()),
        Math.ceil(rect.h * renderer.getPixelRatio()),
      )
    else renderer.getDrawingBufferSize(screenSize)
    const target = moving ? drag : buffer
    const scale = moving ? Math.min(1, Math.sqrt(1250000 / (screenSize.x * screenSize.y))) : 1
    target.setSize(Math.ceil(screenSize.x * scale), Math.ceil(screenSize.y * scale))
    plane.material.uniforms.sheet.value = target.texture
    pixel.set(1 / screenSize.x, 1 / screenSize.y)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    if (rect) {
      renderer.setViewport(rect.x, rect.y, rect.w, rect.h)
      renderer.setScissor(rect.x, rect.y, rect.w, rect.h)
      renderer.setScissorTest(true)
    }
    renderer.render(screen, lens)
  }
}
