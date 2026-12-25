// Artworks made from the logo: two L shapes on a square of eleven units, four, three and four,
// with an empty square of three units between them.

import { canvas, INK, RED, TEAL } from './art.js'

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

function mark(context, x, y, size, hole, colors, quarters = 0) {
  context.save()
  context.translate(x, y)
  context.rotate((quarters * Math.PI) / 2)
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
  const mix = (from, to, part) => {
    const value = (color, at) => parseInt(color.slice(at, at + 2), 16)
    return `rgb(${[1, 3, 5].map((at) => Math.round(value(from, at) + (value(to, at) - value(from, at)) * part))})`
  }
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

// Rings: the logo drawn in lines, one inside the other. The places where its halves meet move around.
canvas('.rings', (context, width, height, time) => {
  const pair = width > 600 ? 2 : 1
  const gutter = gap(context)
  const size = (width - gutter * (pair - 1)) / pair
  const count = 12
  const line = size / 2 / (count * 1.5 + 1)
  // A place on a square around 0,0 with sides of 2, from 0 to 4, clockwise from its top left corner.
  const place = (at) => {
    const [side, part] = [Math.floor(at) & 3, (at - Math.floor(at)) * 2 - 1]
    return [[part, -1], [1, part], [-part, 1], [-1, -part]][side]
  }
  for (let square = 0; square < 2; square++) {
    const x = (square % pair) * (size + gutter) + size / 2
    const y = Math.floor(square / pair) * (size + gutter) + size / 2
    const colors = square ? [RED, INK] : [TEAL, INK]
    for (let n = 0; n < count; n++) {
      const radius = size / 2 - line / 2 - n * line * 1.5
      const drift = n * 0.16 * Math.sin(time * 0.2 + square * 1.6)
      const start = 3 + 4 / 11 + drift + 8
      colors.forEach((color, half) => {
        const [from, to] = [start + half * 2, start + half * 2 + 2]
        context.strokeStyle = color
        context.lineWidth = line
        context.beginPath()
        const put = (at) => context.lineTo(...place(at).map((value, axis) => value * radius + (axis ? y : x)))
        put(from)
        for (let corner = Math.floor(from) + 1; corner < to; corner++) put(corner)
        put(to)
        context.stroke()
      })
    }
  }
})

// Rooms: the empty square holds another logo, a quarter turn further, and so on without an end.
canvas('.rooms', (context, width, height, time) => {
  const dots = context.canvas.width / width
  // Edges fall on whole pixels, so that no line shows where two rooms of one color meet.
  const snap = (value) => Math.round(value * dots) / dots
  const depth = time / 12
  let size = Math.max(width, height) * (1 / HOLE) ** (depth % 1)
  for (let room = Math.floor(depth); size > 1; room++) {
    for (const [half, color] of [TEAL, RED].entries()) {
      context.fillStyle = color
      context.beginPath()
      for (let [x, y] of corners(HOLE)) {
        for (let turn = 0; turn < (room + half * 2) % 4; turn++) [x, y] = [-y, x]
        context.lineTo(snap(width / 2 + x * size), snap(height / 2 + y * size))
      }
      context.fill()
    }
    size *= HOLE
  }
})
