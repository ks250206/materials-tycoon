import { Mesh3D, MeshGeometry3D, StandardMaterial, StandardMaterialAlphaMode } from 'pixi3d/pixi7'

export type Point3 = [number, number, number]
export type Ring = [height: number, radius: number]

/** All static faces share one draw call. Vertex colors bake the tabletop's soft key light. */
export class Model {
  private positions: number[] = []
  private colors: number[] = []
  triangle(a: Point3, b: Point3, c: Point3, color: number) {
    const u = b.map((n, i) => n - a[i]),
      v = c.map((n, i) => n - a[i])
    const nx = u[1] * v[2] - u[2] * v[1],
      ny = u[2] * v[0] - u[0] * v[2],
      nz = u[0] * v[1] - u[1] * v[0]
    const length = Math.hypot(nx, ny, nz)
    if (!length) return
    const shade = 0.7 + 0.3 * Math.max(0, (-0.46 * nx + 0.84 * ny + 0.29 * nz) / length)
    const rgb = [(color >> 16) & 255, (color >> 8) & 255, color & 255].map((c) => (c / 255) * shade)
    this.positions.push(...a, ...b, ...c)
    this.colors.push(...rgb, ...rgb, ...rgb)
  }
  quad(a: Point3, b: Point3, c: Point3, d: Point3, color: number) {
    this.triangle(a, b, c, color)
    this.triangle(a, c, d, color)
  }
  /** Stacked horizontal rings support bevels, domes, trees, and turned game pieces. */
  rings(x: number, z: number, layers: Point3[][], color: number) {
    const translate = (p: Point3): Point3 => [p[0] + x, p[1], p[2] + z]
    for (let j = 1; j < layers.length; j++) {
      const lower = layers[j - 1],
        upper = layers[j]
      for (let i = 0; i < upper.length; i++) {
        const k = (i + 1) % upper.length
        this.quad(
          translate(lower[i]),
          translate(upper[i]),
          translate(upper[k]),
          translate(lower[k]),
          color,
        )
      }
    }
    const top = layers[layers.length - 1]
    for (let i = 1; i < top.length - 1; i++)
      this.triangle(translate(top[0]), translate(top[i + 1]), translate(top[i]), color)
  }
  box(x: number, z: number, w: number, d: number, y: number, h: number, color: number, bevel = 0) {
    const ring = (height: number, inset: number): Point3[] => {
      const a = w / 2 - inset,
        b = d / 2 - inset,
        r = Math.min(bevel, a / 2, b / 2)
      return [
        [-a + r, height, -b],
        [a - r, height, -b],
        [a, height, -b + r],
        [a, height, b - r],
        [a - r, height, b],
        [-a + r, height, b],
        [-a, height, b - r],
        [-a, height, -b + r],
      ]
    }
    const layers = [ring(y, 0)]
    if (bevel) layers.push(ring(y + h - Math.min(h / 2, bevel / 2), 0))
    layers.push(ring(y + h, bevel / 3))
    this.rings(x, z, layers, color)
  }
  round(x: number, z: number, levels: Ring[], color: number, sides = 16, rotation = 0) {
    this.rings(
      x,
      z,
      levels.map(([y, r]) =>
        Array.from({ length: sides }, (_, i): Point3 => {
          const a = (i * Math.PI * 2) / sides + rotation
          return [Math.cos(a) * r, y, Math.sin(a) * r]
        }),
      ),
      color,
    )
  }
  rod(a: Point3, b: Point3, r: number, color: number) {
    const axis = b.map((n, i) => n - a[i]),
      length = Math.hypot(...axis)
    const n = axis.map((v) => v / length)
    const cross = (p: number[], q: number[]) => [
      p[1] * q[2] - p[2] * q[1],
      p[2] * q[0] - p[0] * q[2],
      p[0] * q[1] - p[1] * q[0],
    ]
    const tangent = cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])
    const u = tangent.map((v) => v / Math.hypot(...tangent)),
      v = cross(u, n)
    const circle = (p: Point3): Point3[] =>
      Array.from(
        { length: 8 },
        (_, i) =>
          p.map(
            (k, j) =>
              k + r * (u[j] * Math.cos((i * Math.PI) / 4) + v[j] * Math.sin((i * Math.PI) / 4)),
          ) as Point3,
      )
    this.rings(0, 0, [circle(a), circle(b)], color)
  }
  /** Project upward-facing silhouettes onto the grounds once, so rotation needs no shadow pass. */
  groundShadow(width: number, depth: number, groundY: number) {
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = Math.round((768 * depth) / width)
    const ctx = canvas.getContext('2d')!
    const scale = canvas.width / width
    const shadow = new Path2D()
    for (let i = 0; i < this.positions.length; i += 9) {
      const points = [0, 3, 6].map((k) => {
        const x = this.positions[i + k],
          y = this.positions[i + k + 1],
          z = this.positions[i + k + 2]
        const height = Math.max(0, y - groundY)
        return [
          (x + height * 0.52 + width / 2) * scale,
          (z - height * 0.31 + depth / 2) * scale,
          height,
        ]
      })
      if (points.every((p) => p[2] < 0.09)) continue
      const [a, b, c] = points
      // Use just one winding so overlapping faces form a union in the shadow mask.
      if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) >= 0) continue
      shadow.moveTo(a[0], a[1])
      shadow.lineTo(b[0], b[1])
      shadow.lineTo(c[0], c[1])
      shadow.closePath()
    }
    ctx.fillStyle = 'rgba(40, 61, 62, .24)'
    ctx.filter = 'blur(2.2px)'
    ctx.fill(shadow)
    return canvas
  }
  mesh() {
    const geometry = new MeshGeometry3D()
    geometry.positions = {
      buffer: new Float32Array(this.positions),
      normalized: false,
      componentCount: 3,
    }
    geometry.colors = {
      buffer: new Float32Array(this.colors),
      normalized: false,
      componentCount: 3,
    }
    const material = new StandardMaterial()
    material.unlit = true
    material.alphaMode = StandardMaterialAlphaMode.opaque
    return new Mesh3D(geometry, material)
  }
}
