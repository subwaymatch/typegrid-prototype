// The rack: eight magazine covers, four across and two down. Each is a few shapes that move slowly, under one
// large initial for a title, in Archivo at its widest. In the order of the shelf, the initials spell Typegrid.
import { canvas, INK, PALE_RED, RED, TEAL } from './art.js'

const DEEP_TEAL = '#063f3a'
const LIGHT = '#ececec'
// Expanded is 125%.
const face = (size) => `600 expanded ${size}px "Archivo Variable", "Inter Variable", sans-serif`

const circle = (context, x, y, radius, from = 0, to = Math.PI * 2) => {
  context.beginPath()
  context.moveTo(x, y)
  context.arc(x, y, radius, from, to)
  context.fill()
}

// A title, the colors of the paper and the ink of the title, and the picture. A cover is 1 wide and `tall` high.
const covers = [
  ['T', RED, '#fff', (context, tall, time) => {
    context.fillStyle = INK
    circle(context, 0.62, tall * 0.68 + 0.07 * Math.sin(time * 0.5), 0.46)
  }],
  ['Y', LIGHT, INK, (context, tall, time) => {
    context.fillStyle = RED
    for (let n = 0; n < 7; n++) {
      const wide = 0.07 * (0.5 + 0.42 * Math.sin(time * 0.6 - n * 0.55))
      context.fillRect(n / 7 + (1 / 7 - wide * 1.6) / 2, tall * 0.42, wide * 1.6, tall)
    }
  }],
  ['P', INK, '#fff', (context, tall, time) => {
    const turn = time * 0.12
    context.fillStyle = TEAL
    circle(context, 0.5, tall * 0.64, 0.36, turn, turn + Math.PI)
  }],
  ['E', TEAL, INK, (context, tall, time) => {
    for (let n = 0; n < 5; n++) {
      context.fillStyle = n % 2 ? TEAL : DEEP_TEAL
      circle(context, 1, tall, 0.86 - n * 0.17 + 0.035 * Math.sin(time * 0.6 - n * 0.7))
    }
  }],
  ['G', PALE_RED, RED, (context, tall, time) => {
    context.fillStyle = RED
    for (let n = 0; n < 12; n++) {
      const [across, down] = [n % 4, Math.floor(n / 4)]
      const radius = 0.066 + 0.036 * Math.sin(time * 0.8 - across * 0.7 - down * 0.5)
      circle(context, 0.16 + across * 0.2267, tall - 0.16 - (2 - down) * 0.2267, radius)
    }
  }],
  ['R', DEEP_TEAL, TEAL, (context, tall, time) => {
    context.fillStyle = TEAL
    for (let n = 0; n < 3; n++) {
      const y = tall * 0.6 + n * 0.3 + 0.05 * Math.sin(time * 0.5 - n * 0.8)
      context.beginPath()
      context.moveTo(0, y + 0.34)
      context.lineTo(1, y - 0.24)
      context.lineTo(1, y - 0.1)
      context.lineTo(0, y + 0.48)
      context.fill()
    }
  }],
  ['I', LIGHT, INK, (context, tall, time) => {
    const y = tall * 0.56 + 0.1 * Math.sin(time * 0.45)
    context.fillStyle = INK
    context.fillRect(0.5, 0, 0.25, y)
    context.fillStyle = RED
    context.fillRect(0.5, y, 0.25, 0.25)
  }],
  ['D', RED, '#fff', (context, tall, time) => {
    context.fillStyle = '#fff'
    for (let n = 0; n < 5; n++) {
      const high = tall * (0.14 + n * 0.1) + 0.04 * Math.sin(time * 0.6 - n * 0.6)
      context.globalAlpha = 0.2 + n * 0.2
      context.fillRect(n / 5, tall - high, 1 / 5, high)
    }
    context.globalAlpha = 1
  }],
]

document.fonts
  .load(face(20))
  .catch(() => {})
  .then(() => {
    // Where the ink of each initial begins, in ems, so that all of them stand equally far from the edge. Browsers
    // round what they measure, which does not matter at this size.
    const ruler = document.createElement('canvas').getContext('2d')
    ruler.font = face(1000)
    const begins = covers.map(([title]) => -ruler.measureText(title).actualBoundingBoxLeft / 1000)

    canvas('.rack', (context, width, height, time) => {
      const gutter = parseFloat(getComputedStyle(context.canvas).columnGap) || 0
      const wide = (width - gutter * 3) / 4
      const tall = (height - gutter) / 2 / wide
      covers.forEach(([title, paper, ink, picture], n) => {
        const [x, y] = [(n % 4) * (wide + gutter), Math.floor(n / 4) * (height + gutter) * 0.5]
        context.save()
        context.translate(x, y)
        context.scale(wide, wide)
        context.beginPath()
        context.rect(0, 0, 1, tall)
        context.clip()
        context.fillStyle = paper
        context.fillRect(0, 0, 1, tall)
        picture(context, tall, time + n * 1.7)
        context.restore()
        context.fillStyle = ink
        context.font = face(0.36 * wide)
        // The edge is 0.09 wide at the left and at the top. The capitals are 0.686 em tall.
        context.fillText(title, x + (0.09 - 0.36 * begins[n]) * wide, y + (0.09 + 0.36 * 0.686) * wide)
      })
    })
  })
