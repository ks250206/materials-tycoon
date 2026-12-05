import { Texture } from 'pixi.js'
import { Mesh3D, MeshGeometry3D, StandardMaterial, StandardMaterialAlphaMode } from 'pixi3d/pixi7'
import { tiles } from '../game/content'
import { Model } from './geometry'
import type { Point3 } from './geometry'

const ivory = 0xfff1d2,
  steel = 0x778e91,
  navy = 0x345967,
  glass = 0x74b5bf,
  orange = 0xf29858
const lawn = 0xb5c995,
  path = 0xe5d9b9
const tileW = 2.56,
  tileD = 1.94
export function tilePosition(i: number): [number, number] {
  if (i < 6) return [-7.8, 5.94 - i * 1.98]
  if (i < 12) return [-7.8 + (i - 6) * 2.6, -5.94]
  if (i < 18) return [7.8, -5.94 + (i - 12) * 1.98]
  return [7.8 - (i - 18) * 2.6, 5.94]
}
function pine(m: Model, x: number, z: number, scale: number, col: number) {
  m.round(
    x + 0.08,
    z + 0.05,
    [
      [0.2, 0.4 * scale],
      [0.212, 0.4 * scale],
    ],
    0x8da881,
    10,
  )
  m.round(
    x,
    z,
    [
      [0.2, 0.09 * scale],
      [0.7 * scale, 0.09 * scale],
    ],
    0x92775b,
    7,
  )
  const layer = (y: number, r: number, h: number, c: number) =>
    m.round(
      x,
      z,
      [
        [0.2 + y * scale, r * scale],
        [0.2 + (y + h) * scale, 0.012],
      ],
      c,
      7,
      0.19,
    )
  layer(0.26, 0.46, 0.91, col)
  layer(0.63, 0.36, 0.83, col + 0x080b06)
  layer(0.98, 0.25, 0.68, col + 0x14170f)
}
function labBlock(m: Model, x: number, z: number, w: number, d: number, floors: number) {
  m.box(x + 0.08, z + 0.08, w + 0.42, d + 0.4, 0.2, 0.055, 0xa5aa8e, 0.1)
  m.box(x, z, w + 0.28, d + 0.26, 0.24, 0.16, 0xd8c8a8, 0.07)
  const floorHeight = 0.72
  for (let i = 0; i < floors; i++) {
    const y = 0.4 + i * floorHeight
    m.box(x, z, w, d, y, 0.7, ivory, 0.04)
    m.box(x, z, w + 0.025, d + 0.025, y + 0.22, 0.34, navy)
    for (const sign of [-1, 1]) {
      for (let j = 0; j < Math.floor(w / 0.45); j++) {
        const count = Math.floor(w / 0.45),
          span = w / count
        m.box(
          x - w / 2 + span * (j + 0.5),
          z + sign * (d / 2 + 0.02),
          span - 0.075,
          0.036,
          y + 0.24,
          0.27,
          (i + j) % 3 ? glass : 0x9bcbd0,
        )
      }
      for (let j = 0; j < Math.floor(d / 0.45); j++) {
        const count = Math.floor(d / 0.45),
          span = d / count
        m.box(
          x + sign * (w / 2 + 0.02),
          z - d / 2 + span * (j + 0.5),
          0.036,
          span - 0.075,
          y + 0.24,
          0.27,
          j % 3 ? glass : 0x94c6cc,
        )
      }
    }
  }
  const top = 0.4 + floors * floorHeight
  m.box(x, z, w + 0.17, d + 0.15, top - 0.06, 0.13, 0xfff4d9, 0.035)
  m.box(x, z, w - 0.18, d - 0.18, top + 0.07, 0.055, 0xb4c4bd, 0.025)
  return top + 0.125
}
function vents(m: Model, x: number, z: number, y: number) {
  m.box(x, z, 0.7, 0.46, y, 0.23, 0xeae7cd, 0.05)
  for (let i = 0; i < 5; i++) m.box(x - 0.24 + i * 0.12, z, 0.045, 0.32, y + 0.23, 0.014, steel)
}
function antenna(m: Model, x: number, z: number, y: number) {
  m.round(
    x,
    z,
    [
      [y, 0.24],
      [y + 0.09, 0.24],
      [y + 0.13, 0.08],
      [y + 0.5, 0.08],
    ],
    steel,
    10,
  )
  const height = y + 0.48
  // A tilted parabolic receiver, with three struts meeting at the feed horn.
  const point = (radius: number, angle: number): Point3 => {
    const u = radius * Math.cos(angle),
      v = radius * Math.sin(angle),
      bowl = 0.44 * radius * radius
    return [x + u, height + bowl * 0.82 + v * 0.57, z + bowl * 0.57 - v * 0.82]
  }
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10,
      b = ((i + 1) * Math.PI) / 10
    for (let j = 0; j < 3; j++) {
      const inner = j * 0.18,
        outer = (j + 1) * 0.18
      const face = [point(inner, a), point(outer, a), point(outer, b), point(inner, b)] as const
      m.quad(...face, i % 4 === 0 ? 0xf7ead0 : 0xe9e4cd)
      m.quad(face[3], face[2], face[1], face[0], steel)
    }
    if (i % 7 === 0) m.rod(point(0.48, a), [x, height + 0.6, z + 0.42], 0.021, steel)
  }
  m.round(
    x,
    z + 0.42,
    [
      [height + 0.56, 0.055],
      [height + 0.67, 0.06],
    ],
    orange,
    8,
  )
}
function institute(m: Model) {
  const top = labBlock(m, -2.1, -1.74, 3.12, 1.98, 4)
  const wing = labBlock(m, -4.43, -1.83, 1.52, 1.76, 2)
  antenna(m, -4.46, -1.8, wing)
  m.box(-3.25, -0.72, 0.22, 0.13, 0.38, 2.9, orange, 0.04)
  m.box(-2.09, -0.57, 1.44, 0.71, 1.02, 0.1, orange, 0.045)
  for (const x of [-2.7, -1.48]) m.box(x, -0.31, 0.075, 0.075, 0.25, 0.79, steel)
  m.box(-2.1, -0.72, 0.59, 0.13, 0.4, 0.6, navy)
  vents(m, -2.79, -1.9, top)
  vents(m, -2.79, -1.32, top)
  m.box(-1.45, -1.86, 0.95, 0.8, top, 0.41, ivory, 0.06)
  m.round(
    -1.45,
    -1.86,
    [
      [top + 0.41, 0.12],
      [top + 1.24, 0.065],
    ],
    steel,
    10,
  )
  m.round(
    -1.45,
    -1.86,
    [
      [top + 1.22, 0.08],
      [top + 1.37, 0.03],
    ],
    orange,
    8,
  )
}
function observatory(m: Model) {
  const x = -3.73,
    z = 1.9
  m.round(
    x + 0.09,
    z + 0.1,
    [
      [0.2, 1.32],
      [0.23, 1.32],
    ],
    0x99a986,
    24,
  )
  m.round(
    x,
    z,
    [
      [0.23, 1.2],
      [0.38, 1.24],
      [0.44, 1.15],
      [1.06, 1.15],
      [1.14, 1.22],
    ],
    ivory,
    24,
  )
  m.round(
    x,
    z,
    [
      [0.65, 1.157],
      [0.82, 1.157],
    ],
    navy,
    24,
  )
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9
    m.box(x + Math.cos(a) * 1.155, z + Math.sin(a) * 1.155, 0.07, 0.07, 0.65, 0.17, ivory)
  }
  m.round(
    x,
    z,
    [
      [1.14, 1.18],
      [1.25, 1.18],
    ],
    0x3f7582,
    24,
  )
  const profile: [number, number][] = []
  for (let i = 0; i <= 8; i++) {
    const a = (i * Math.PI) / 16
    profile.push([1.24 + Math.sin(a) * 1.09, 1.12 * Math.cos(a)])
  }
  m.round(x, z, profile, 0x87c9cf, 24)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    for (let j = 1; j < profile.length; j++) {
      const at = (p: [number, number]): Point3 => [
        x + Math.cos(a) * p[1],
        p[0] + 0.008,
        z + Math.sin(a) * p[1],
      ]
      m.rod(at(profile[j - 1]), at(profile[j]), 0.021, 0xb9ddda)
    }
  }
  m.round(
    x,
    z,
    [
      [2.32, 0.14],
      [2.39, 0.1],
    ],
    ivory,
    12,
  )
  m.box(x, z + 1.1, 0.58, 0.34, 0.23, 0.54, navy, 0.04)
}
function solarLab(m: Model) {
  const x = 3.28,
    z = 2.13,
    top = labBlock(m, x, z, 3.15, 1.64, 2)
  for (const dx of [-0.77, 0.77]) {
    const left = x + dx - 0.66,
      right = x + dx + 0.66,
      back = z - 0.62,
      front = z + 0.52
    const pos = (u: number, v: number, lift = 0): Point3 => [
      left + (right - left) * u,
      top + 0.18 + (1 - v) * 0.32 + lift,
      back + (front - back) * v,
    ]
    m.quad(pos(0, 0), pos(0, 1), pos(1, 1), pos(1, 0), 0xc2d8d6)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        const l = i / 4 + 0.013,
          r = (i + 1) / 4 - 0.013,
          b = j / 3 + 0.018,
          f = (j + 1) / 3 - 0.018
        m.quad(
          pos(l, b, 0.009),
          pos(l, f, 0.009),
          pos(r, f, 0.009),
          pos(r, b, 0.009),
          (i + j) % 3 === 0 ? 0x426b88 : 0x325675,
        )
      }
    for (const off of [-0.45, 0.45]) m.box(x + dx + off, back + 0.18, 0.06, 0.09, top, 0.44, steel)
  }
}
function powerPlant(m: Model) {
  const x = 3.34,
    z = -2.36
  m.box(x, z, 3.91, 2.36, 0.21, 0.14, 0xd5cbb2, 0.1)
  const roof = labBlock(m, 2.4, -2.24, 1.66, 1.32, 1)
  m.box(2.4, -2.24, 1.82, 1.5, roof, 0.13, orange, 0.045)
  for (const [tx, tz, h, r] of [
    [3.89, -2.68, 2.28, 0.57],
    [4.63, -1.74, 1.67, 0.43],
  ]) {
    m.round(
      tx,
      tz,
      [
        [0.36, r],
        [0.48, r * 1.05],
        [0.53, r],
        [h, r],
        [h + 0.2, r * 0.86],
        [h + 0.3, 0.15],
      ],
      0xc4d8d2,
      20,
    )
    for (const y of [0.64, h - 0.32, h - 0.14])
      m.round(
        tx,
        tz,
        [
          [y, r + 0.015],
          [y + 0.072, r + 0.015],
        ],
        y === 0.64 ? steel : orange,
        20,
      )
    m.round(
      tx,
      tz,
      [
        [h + 0.3, 0.12],
        [h + 0.46, 0.1],
      ],
      navy,
      12,
    )
  }
  // Service piping crosses the rear of the energy lab on two steel supports.
  for (const px of [2.15, 4.05]) m.box(px, -3.37, 0.12, 0.12, 0.35, 1.43, steel)
  m.rod([2.15, 1.77, -3.37], [4.05, 1.77, -3.37], 0.09, orange)
  m.rod([4.05, 1.77, -3.37], [4.05, 1.77, -2.7], 0.09, orange)
  m.rod([3.88, 1.44, -2.68], [3.22, 1.44, -2.68], 0.1, orange)
  m.rod([3.22, 1.44, -2.68], [3.22, 0.55, -2.68], 0.1, orange)
}
function plaza(m: Model) {
  m.box(0, 0, 12.9, 0.86, 0.202, 0.015, path)
  m.box(0.36, 0, 0.89, 9.82, 0.204, 0.016, path)
  m.round(
    0.36,
    0,
    [
      [0.22, 1.13],
      [0.28, 1.13],
    ],
    0xe8debd,
    12,
  )
  m.round(
    0.36,
    0,
    [
      [0.28, 0.6],
      [0.4, 0.6],
      [0.47, 0.51],
    ],
    0xaebdb4,
    8,
  )
  m.round(
    0.36,
    0,
    [
      [0.47, 0.22],
      [0.69, 0.27],
      [1.16, 0.47],
      [1.7, 0.1],
      [1.87, 0],
    ],
    0xe8984d,
    5,
    -0.3,
  )
  m.round(
    0.02,
    0.08,
    [
      [0.46, 0.19],
      [0.84, 0.26],
      [1.21, 0.09],
      [1.28, 0],
    ],
    0xf4b864,
    5,
  )
  for (const [x, z] of [
    [-0.55, 1.09],
    [1.28, -1.05],
    [-4.9, 0.63],
    [3.5, 0.65],
  ]) {
    m.box(x, z, 0.6, 0.18, 0.46, 0.09, 0xb5875f, 0.02)
    for (const dx of [-0.2, 0.2]) m.box(x + dx, z, 0.06, 0.14, 0.22, 0.24, steel)
  }
  for (const [x, z] of [
    [-5.61, -0.55],
    [1.02, 3.66],
    [5.46, 0.52],
    [-0.28, -3.84],
  ]) {
    m.round(
      x,
      z,
      [
        [0.2, 0.052],
        [0.98, 0.045],
      ],
      steel,
      8,
    )
    m.round(
      x,
      z,
      [
        [0.96, 0.12],
        [1.02, 0.14],
        [1.13, 0.08],
      ],
      0xffe7b0,
      8,
    )
  }
}
export function campusModel() {
  const m = new Model()
  m.box(0.11, 0.16, 18.53, 14.19, -0.65, 0.14, 0x203e43, 0.26)
  m.box(0, 0, 18.53, 14.19, -0.52, 0.42, 0x8b947e, 0.23)
  m.box(0, 0, 18.55, 14.21, -0.18, 0.11, 0xd7bc8c, 0.18)
  m.box(0, 0, 18.53, 14.18, -0.09, 0.15, 0x889f8e, 0.18)
  m.box(0, 0, 12.98, 9.88, 0.056, 0.146, lawn, 0.13)
  tiles.forEach((t, i) => {
    const [x, z] = tilePosition(i)
    m.box(x, z, tileW, tileD, 0.059, 0.2, t.kind === 'hub' ? 0xe6a45f : 0xeae1c5, 0.09)
  })
  plaza(m)
  institute(m)
  observatory(m)
  solarLab(m)
  powerPlant(m)
  const trees = [
    [-5.8, 3.71, 1.18],
    [-5.33, 4.05, 0.82],
    [-5.86, 2.89, 0.78],
    [-5.82, -3.66, 1.04],
    [-5.18, -3.96, 0.71],
    [-3.84, -3.8, 0.92],
    [-0.37, -3.79, 0.95],
    [0.94, -3.84, 0.79],
    [5.65, -3.69, 1.03],
    [5.8, -3.0, 0.74],
    [5.75, 1.95, 1.04],
    [5.71, 2.68, 0.71],
    [5.48, 3.86, 0.92],
    [4.78, 3.98, 0.65],
    [1.42, 3.78, 0.83],
    [-1.32, 3.85, 0.99],
    [-1.99, 4.14, 0.73],
    [-5.65, -0.93, 0.79],
  ]
  trees.forEach(([x, z, s], i) => pine(m, x, z, s, [0x629d76, 0x74a97a, 0x488773][i % 3]))
  const shadowCanvas = m.groundShadow(12.98, 9.88, 0.224)
  const shadow = groundPlane(shadowCanvas, 12.98, 9.88, 0.227)
  return { mesh: m.mesh(), shadow }
}

function texturedSurface(
  positions: number[],
  uvs: number[],
  canvas: HTMLCanvasElement,
  transparent = false,
) {
  const geometry = new MeshGeometry3D()
  geometry.positions = { buffer: new Float32Array(positions), normalized: false, componentCount: 3 }
  geometry.uvs = [{ buffer: new Float32Array(uvs), normalized: false, componentCount: 2 }]
  const material = new StandardMaterial()
  material.unlit = true
  material.alphaMode = transparent
    ? StandardMaterialAlphaMode.blend
    : StandardMaterialAlphaMode.opaque
  const texture = Texture.from(canvas)
  texture.baseTexture.anisotropicLevel = 4
  material.baseColorTexture = texture
  return { mesh: new Mesh3D(geometry, material), texture }
}

function groundPlane(canvas: HTMLCanvasElement, width: number, depth: number, y: number) {
  const w = width / 2,
    d = depth / 2
  return texturedSurface(
    [-w, y, -d, -w, y, d, w, y, d, -w, y, -d, w, y, d, w, y, -d],
    [0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0],
    canvas,
    true,
  )
}

const tilePalette = {
  hub: ['#efac69', '#633c2d'],
  equipment: ['#c0dad4', '#385f60'],
  event: ['#e1d3e9', '#715e81'],
}
export function tileFaces() {
  const atlas = document.createElement('canvas')
  atlas.width = 2048
  atlas.height = 1024
  const ctx = atlas.getContext('2d')!,
    positions: number[] = [],
    uvs: number[] = []
  tiles.forEach((tile, i) => {
    const col = i % 8,
      row = Math.floor(i / 8),
      ox = col * 256,
      oy = row * 256,
      [bg, ink] = tilePalette[tile.kind]
    ctx.save()
    ctx.translate(ox, oy)
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 256, 192)
    ctx.fillStyle = ink
    ctx.globalAlpha = 0.46
    ctx.fillRect(14, 14, 228, 3)
    ctx.globalAlpha = 1
    ctx.font = 'bold 51px sans-serif'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.fillText(String(i).padStart(2, '0'), 18, 61)
    ctx.font = 'bold 29px sans-serif'
    ctx.fillText(
      i === 0
        ? 'START'
        : (tile.method?.toUpperCase() ??
            { hub: 'HUB', equipment: 'LAB', event: 'EVENT' }[tile.kind]),
      18,
      147,
    )
    ctx.translate(193, 83)
    ctx.lineWidth = 6
    ctx.strokeStyle = ink
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    if (tile.kind === 'hub') {
      ctx.moveTo(-20, 4)
      ctx.lineTo(0, -19)
      ctx.lineTo(20, 4)
      ctx.moveTo(-12, 0)
      ctx.lineTo(-12, 20)
      ctx.lineTo(12, 20)
      ctx.lineTo(12, 0)
    } else if (tile.kind === 'equipment') {
      ctx.moveTo(-8, -20)
      ctx.lineTo(8, -20)
      ctx.moveTo(5, -20)
      ctx.lineTo(5, -5)
      ctx.lineTo(19, 17)
      ctx.lineTo(-19, 17)
      ctx.lineTo(-5, -5)
      ctx.lineTo(-5, -20)
    } else {
      ctx.moveTo(3, -21)
      ctx.lineTo(-15, 4)
      ctx.lineTo(-1, 4)
      ctx.lineTo(-3, 22)
      ctx.lineTo(15, -4)
      ctx.lineTo(1, -4)
      ctx.closePath()
    }
    ctx.stroke()
    ctx.restore()
    const [x, z] = tilePosition(i),
      w = tileW / 2 - 0.1,
      d = tileD / 2 - 0.105,
      y = 0.262
    const corners = [
      [x - w, y, z - d],
      [x + w, y, z - d],
      [x + w, y, z + d],
      [x - w, y, z + d],
    ]
    const coords = [
      [0.007, 0.01],
      [0.993, 0.01],
      [0.993, 0.99],
      [0.007, 0.99],
    ]
    for (const idx of [0, 3, 2, 0, 2, 1]) {
      positions.push(...corners[idx])
      uvs.push(
        (ox + coords[idx][0] * 256) / atlas.width,
        (oy + coords[idx][1] * 192) / atlas.height,
      )
    }
  })
  return texturedSurface(positions, uvs, atlas)
}
export function pawnModel(color: string, player: boolean) {
  const m = new Model(),
    c = parseInt(color.slice(1), 16),
    h = player ? 1 : 0.77
  m.round(
    0,
    0,
    [
      [0.01, 0.23],
      [0.055, 0.29],
      [0.13, 0.29],
      [0.17, 0.22],
    ],
    0x45575a,
    18,
  )
  m.round(
    0,
    0,
    [
      [0.13, 0.25],
      [0.2, 0.26],
      [0.25, 0.22],
      [0.48 * h, 0.13],
      [0.57 * h, 0.13],
    ],
    c,
    18,
  )
  m.round(
    0,
    0,
    [
      [0.48 * h, 0.08],
      [0.54 * h, 0.16],
      [0.66 * h, 0.2],
      [0.76 * h, 0.17],
      [0.84 * h, 0.09],
      [0.86 * h, 0],
    ],
    c,
    18,
  )
  return m.mesh()
}
