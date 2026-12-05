import { Application } from 'pixi.js'
import { Camera, Point3D } from 'pixi3d/pixi7'
import { labs, tiles } from '../game/content'
import { campusModel, pawnModel, tileFaces, tilePosition } from './model'

export function mountCampus(
  host: HTMLElement,
  initial: number[],
  onTile: (i: number) => void,
  onLost: () => void,
) {
  const app = new Application<HTMLCanvasElement>({
    antialias: true,
    backgroundAlpha: 0,
    autoDensity: true,
    autoStart: false,
    resolution: Math.min(2, Math.max(1.5, window.devicePixelRatio)),
    width: 1,
    height: 1,
    powerPreference: 'low-power',
  })
  const canvas = app.view
  const renderer = app.renderer
  const camera = renderer.plugins.camera as Camera
  camera.orthographic = true
  const terrain = campusModel(),
    faces = tileFaces()
  app.stage.addChild(terrain.mesh, terrain.shadow.mesh, faces.mesh)
  const pawns = labs.map((lab, i) => app.stage.addChild(pawnModel(lab.color, i === 0)))
  const label = document.createElement('span')
  label.className = 'pawn-label'
  label.textContent = 'YOU'
  label.setAttribute('aria-hidden', 'true')
  canvas.setAttribute(
    'aria-label',
    '研究キャンパスの3D盤面。ドラッグで回転、マスを選ぶと詳細を表示。',
  )
  host.append(canvas, label)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let yaw = 0.58,
    goalYaw = yaw,
    frame = 0,
    lastTime = 0
  let positions = initial.slice(),
    startPositions = initial.slice(),
    started = -10000
  let pointer: { id: number; x: number; y: number; yaw: number; dragged: boolean } | null = null
  const target = new Point3D(0, 0.05, 0)
  const offsets = [
    [-0.42, 0.37],
    [0.39, 0.37],
    [-0.42, -0.36],
    [0.39, -0.36],
  ]
  function render(now: number) {
    frame = 0
    const { width, height } = renderer.screen
    const elapsed = Math.min(1, Math.max(0, (now - lastTime) / 90))
    yaw += (goalYaw - yaw) * (reduceMotion.matches ? 1 : elapsed)
    lastTime = now
    if (Math.abs(yaw - goalYaw) < 0.001) yaw = goalYaw
    const pitch = width / height > 1.8 ? 0.48 : 0.55
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    camera.position.set(
      40 * s * Math.cos(pitch),
      target.y + 40 * Math.sin(pitch),
      40 * c * Math.cos(pitch),
    )
    camera.transform.updateTransform()
    camera.transform.lookAt(target)
    const halfWidth = 9.4 * Math.abs(c) + 7.13 * Math.abs(s)
    const halfDepth = 9.4 * Math.abs(s) + 7.13 * Math.abs(c)
    camera.orthographicSize = Math.max(
      halfDepth * Math.sin(pitch) + 0.65,
      ((halfWidth * height) / width) * 1.075,
    )
    let moving = false
    pawns.forEach((pawn, i) => {
      const steps = (positions[i] - startPositions[i] + tiles.length) % tiles.length
      const progress = Math.min(
        steps,
        reduceMotion.matches ? steps : Math.max(0, (now - started) / 145),
      )
      const whole = Math.floor(progress),
        t = progress - whole
      const from = tilePosition((startPositions[i] + whole) % tiles.length),
        to = tilePosition((startPositions[i] + whole + 1) % tiles.length)
      const stacked = positions.some((p, j) => p === positions[i] && i !== j)
      const [dx, dz] = stacked ? offsets[i] : [0, 0]
      pawn.position.set(
        from[0] + (to[0] - from[0]) * t + dx,
        0.27 + 0.27 * Math.sin(t * Math.PI),
        from[1] + (to[1] - from[1]) * t + dz,
      )
      moving ||= progress < steps
    })
    const human = pawns[0].position
    const marker = camera.worldToScreen(human.x, human.y + 1.07, human.z)
    label.style.left = marker.x + 'px'
    label.style.top = marker.y + 'px'
    app.render()
    if (moving || yaw !== goalYaw) invalidate()
  }
  function invalidate() {
    if (!frame) frame = requestAnimationFrame(render)
  }
  function resize() {
    renderer.resize(Math.max(1, host.clientWidth), Math.max(1, host.clientHeight))
    invalidate()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  const down = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0) return
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, dragged: false }
    canvas.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    if (!pointer || e.pointerId !== pointer.id) return
    const dx = e.clientX - pointer.x
    pointer.dragged ||= Math.hypot(dx, e.clientY - pointer.y) > 5
    if (pointer.dragged) {
      goalYaw = pointer.yaw - dx * 0.009
      yaw = goalYaw
      invalidate()
    }
  }
  const up = (e: PointerEvent) => {
    const gesture = pointer
    pointer = null
    if (!gesture || e.pointerId !== gesture.id || gesture.dragged) return
    const rect = canvas.getBoundingClientRect(),
      ray = camera.screenToRay(e.clientX - rect.left, e.clientY - rect.top)
    if (!ray) return
    const t = (0.26 - ray.origin.y) / ray.direction.y
    const x = ray.origin.x + ray.direction.x * t,
      z = ray.origin.z + ray.direction.z * t
    const index = tiles.findIndex((_, i) => {
      const [tx, tz] = tilePosition(i)
      return Math.abs(x - tx) < 1.29 && Math.abs(z - tz) < 0.98
    })
    if (index >= 0) onTile(index)
  }
  const cancel = () => {
    pointer = null
  }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', cancel)
  canvas.addEventListener('webglcontextlost', onLost)
  return {
    move(next: number[]) {
      if (next.every((p, i) => positions[i] === p)) return
      startPositions = positions
      positions = next.slice()
      started = performance.now()
      invalidate()
    },
    rotate(direction: number) {
      goalYaw += (direction * Math.PI) / 4
      invalidate()
    },
    destroy() {
      observer.disconnect()
      cancelAnimationFrame(frame)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', cancel)
      canvas.removeEventListener('webglcontextlost', onLost)
      label.remove()
      for (const mesh of [terrain.mesh, terrain.shadow.mesh, faces.mesh, ...pawns])
        mesh.destroy({ geometry: true, material: true })
      faces.texture.destroy(true)
      terrain.shadow.texture.destroy(true)
      app.destroy(true, { children: true })
    },
  }
}
