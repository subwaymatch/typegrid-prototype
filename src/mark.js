// Artworks made from the logo: two L shapes on a square of eleven units, four, three and four,
// with an empty square of three units between them.

import { canvas, RED, TEAL } from './art.js'

const DEEP_TEAL = '#063f3a'
const DEEP_RED = '#7c160c'
const HOLE = 3 / 11

// The upper L in a square around 0,0 with sides of 1. Half a turn makes the lower one.
const corners = (hole) => {
  const [side, inner] = [0.5, hole / 2]
  return [
    [-side, -side],
    [side, -side],
    [side, -inner],
    [-inner, -inner],
    [-inner, inner],
    [-side, inner],
  ]
}

// The page's gutter, which the canvas gets as its column gap.
const gap = (context) => parseFloat(getComputedStyle(context.canvas).columnGap)

function mark(context, x, y, size, hole, colors) {
  context.save()
  context.translate(x, y)
  context.scale(size, size)
  for (const color of colors) {
    context.fillStyle = color
    context.beginPath()
    for (const point of corners(hole)) context.lineTo(...point)
    context.fill()
    context.rotate(Math.PI)
  }
  context.restore()
}

// A color part of the way to another one.
function mix(from, to, part) {
  const value = (color, at) => parseInt(color.slice(at, at + 2), 16)
  return `rgb(${[1, 3, 5].map((at) => Math.round(value(from, at) + (value(to, at) - value(from, at)) * part))})`
}

// A flat shape with a hairline of its own color, so that no paper shows between it and its neighbors.
function flat(context, points, color) {
  context.fillStyle = context.strokeStyle = color
  context.lineWidth = 0.5
  context.lineJoin = 'round'
  context.beginPath()
  for (const point of points) context.lineTo(...point)
  context.closePath()
  context.fill()
  context.stroke()
}

const HALVES = [
  [TEAL, DEEP_TEAL],
  [RED, DEEP_RED],
]

// One half of the logo as a solid, seen from a corner like the towers. 0 is the upper half, at the back.
function solid(context, x, y, size, half, height, away = 0) {
  const side = half ? 1 : -1
  const place = ([across, along], up) => [
    x + (across - along) * size * Math.SQRT1_2,
    y + ((across + along) * Math.SQRT1_2 * 0.58 + side * away - up) * size,
  ]
  const shape = corners(HOLE).map(([across, along]) => [-side * across, -side * along])
  shape.forEach((from, edge) => {
    const to = shape[(edge + 1) % 6]
    const facing = Math.atan2(from[0] - to[0], to[1] - from[1]) + Math.PI / 4
    if (Math.sin(facing) < 0.01) return
    const wall = [place(from, 0), place(to, 0), place(to, height), place(from, height)]
    flat(context, wall, mix(...HALVES[half], 0.42 + 0.4 * Math.cos(facing)))
  })
  flat(context, shape.map((point) => place(point, height)), HALVES[half][0])
}

// Three things side by side, each as wide as four columns. A phone has room for one.
function thirds(context, width, draw) {
  const count = width > 600 ? 3 : 1
  const four = (width - gap(context) * (count - 1)) / count
  for (let n = 0; n < count; n++) draw(n, n * (four + gap(context)) + four / 2, four * Math.SQRT1_2)
}

// Weights: the logo twelve times, with an empty square that grows from almost nothing to almost everything.
canvas('.weights', (context, width, height, time) => {
  const across = width > 900 ? 6 : width > 500 ? 4 : 3
  const gutter = gap(context)
  const size = (width - gutter * (across - 1)) / across
  for (let n = 0; n < 12; n++) {
    const hole = (n + 0.8 + 1.1 * Math.sin(time * 0.7 - n * 0.55)) / 13
    const x = (n % across) * (size + gutter) + size / 2
    const y = Math.floor(n / across) * (size + gutter) + size / 2
    mark(context, x, y, size, Math.max(0.02, hole), [TEAL, RED])
  }
})

// Towers: the logo cut into thin floors, seen from a corner. Each floor is turned a little more than the last.
{
  const FLOORS = 26

  canvas('.towers', (context, width, height, time) => {
    const count = width > 600 ? 3 : 1
    // Standing on a corner, a tower is as wide as four columns.
    const four = (width - gap(context) * (count - 1)) / count
    const size = four * Math.SQRT1_2
    const floor = (height * 0.94 - size * 0.82) / FLOORS
    for (let tower = 0; tower < count; tower++) {
      const middle = tower * (four + gap(context)) + four / 2
      const twist = Math.sin(time * 0.22 + tower * 1.15) * Math.PI * 0.5
      for (let n = 0; n < FLOORS; n++) {
        const angle = Math.PI / 4 + (twist * n) / (FLOORS - 1)
        const ground = height * 0.97 - size * 0.41 - n * floor
        // Seen from above at thirty-five degrees, so that depth is drawn a little shorter.
        const place = ([x, y], up, half) => {
          const [cos, sin] = [Math.cos(angle + half), Math.sin(angle + half)]
          return [middle + (x * cos - y * sin) * size, ground + (x * sin + y * cos) * size * 0.58 - up * floor]
        }
        const shape = corners(HOLE)
        const halves = [
          [0, TEAL, DEEP_TEAL],
          [Math.PI, RED, DEEP_RED],
        ]
        // The walls that face us: the outer ones and those of the shaft in the middle.
        for (const [half, light, dark] of halves) {
          for (const edge of [0, 1, 3, 2, 5]) {
            const [from, to] = [shape[edge], shape[(edge + 1) % 6]]
            const [across, along] = [to[0] - from[0], to[1] - from[1]]
            const facing = Math.atan2(-across, along) + angle + half
            if (Math.sin(facing) <= 0.001 || edge === 2) continue
            const points = [place(from, 0, half), place(to, 0, half), place(to, 1, half), place(from, 1, half)]
            context.fillStyle = mix(light, dark, 0.42 + 0.4 * Math.cos(facing))
            context.beginPath()
            for (const point of points) context.lineTo(...point)
            context.fill()
          }
        }
        for (const [half, light] of halves) {
          context.fillStyle = light
          context.beginPath()
          for (const point of shape) context.lineTo(...place(point, 1, half))
          context.fill()
        }
      }
    }
  })
}

// Fit: the two parts of the logo come apart, wait, and close around the empty square again.
canvas('.fit', (context, width, height, time) => {
  thirds(context, width, (n, x, size) => {
    const part = Math.min(1, Math.max(0, 0.5 + 0.75 * Math.sin(time * 0.6 - n * 1.3 + 0.6)))
    const away = part * part * (3 - 2 * part) * 0.24
    for (const half of [0, 1]) solid(context, x, height / 2 + size * 0.17, size, half, 0.34, away)
  })
})

// Cubes: the logo on every side of a cube that turns.
canvas('.cubes', (context, width, height, time) => {
  const turn = (a, b, angle) => [a * Math.cos(angle) - b * Math.sin(angle), a * Math.sin(angle) + b * Math.cos(angle)]
  // Each side as the way it faces, and where a point of the logo falls on it.
  const sides = [
    [[0, 0, -1], ([x, y]) => [x, y, -0.5]],
    [[0, 0, 1], ([x, y]) => [-x, y, 0.5]],
    [[-1, 0, 0], ([x, y]) => [-0.5, y, -x]],
    [[1, 0, 0], ([x, y]) => [0.5, y, x]],
    [[0, -1, 0], ([x, y]) => [x, -0.5, -y]],
  ]
  thirds(context, width, (n, middle, size) => {
    const spin = time * 0.3 + n * 0.52
    const see = ([x, y, z]) => {
      ;[x, z] = turn(x, z, spin)
      ;[y, z] = turn(y, z, 0.55)
      return [x, y, z]
    }
    for (const [way, on] of sides) {
      const [x, y, z] = see(way)
      if (z > -0.01) continue
      const shade = 0.62 - 0.62 * Math.max(0, -x * 0.5 - y * 0.75 - z * 0.45)
      HALVES.forEach(([light, dark], half) => {
        const shape = corners(HOLE).map(([a, b]) => see(on(half ? [-a, -b] : [a, b])))
        flat(context, shape.map((point) => [middle + point[0] * size, height / 2 + point[1] * size]), mix(light, dark, shade))
      })
    }
  })
})

// Courtyards: a town of logos, seen from above, in which the houses slowly grow and shrink.
canvas('.courtyards', (context, width, height, time) => {
  const count = width > 600 ? 6 : 4
  const pitch = 1.24
  // From its left corner to its right one, the town is as wide as the page.
  const size = (width * Math.SQRT1_2) / (pitch * (count - 1) + 1)
  const front = height - (pitch * (count - 1) + 1) * size * Math.SQRT1_2 * 0.58
  // The houses at the back first.
  for (let depth = 0; depth < count * 2 - 1; depth++) {
    for (let across = Math.max(0, depth - count + 1); across <= Math.min(depth, count - 1); across++) {
      const along = depth - across
      const x = width / 2 + (across - along) * pitch * size * Math.SQRT1_2
      const y = front + (depth - count + 1) * pitch * size * Math.SQRT1_2 * 0.58
      for (const half of [0, 1]) {
        const wave = Math.sin(time * 0.5 + across * 1.1 - along * 0.8 + half * 2.1)
        solid(context, x, y, size, half, 0.42 + 0.3 * wave)
      }
    }
  }
})
