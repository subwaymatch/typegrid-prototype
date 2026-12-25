// The plates made of letters. Like those in art.js, each does nothing if its element is not on the page.

import { canvas, GRAY, INK, PAPER, RED, TEAL } from './art.js'

const NAME = "'Inter Variable', Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
const face = (size, weight = 600) => `${weight} ${size}px ${NAME}`

// A canvas does not wait for the typeface by itself.
const ready = document.fonts.load(face(20)).catch(() => {})
const lettering = (...plate) => ready.then(() => canvas(...plate))

// Sets a word letter by letter, because not every browser can track text on a canvas.
// Gives back its width from the first letter's left edge to the last one's right edge.
function spell(context, word, x, y, gap = 0, draw = 'fillText') {
  let at = 0
  let end = 0
  let start = 0
  ;[...word].forEach((letter, n) => {
    const box = context.measureText(letter)
    if (!n) at = start = box.actualBoundingBoxLeft
    if (draw) context[draw](letter, x + at, y)
    end = at + box.actualBoundingBoxRight
    at += box.width + gap
  })
  return end
}

// Basket: seven bands of text cross twelve others, and every second crossing goes underneath.
lettering('.basket', (context, width, height, time) => {
  const u = width / 1160
  const [band, step, margin] = [60 * u, 100 * u, 6 * u]
  const [rows, columns] = [7, 12]
  context.font = face(46 * u)
  const strip = (word, length, y, shift) => {
    const wide = context.measureText(word).width
    context.fillStyle = INK
    context.fillRect(0, y, length, band)
    context.fillStyle = PAPER
    for (let x = (((shift % wide) + wide) % wide) - wide; x < length; x += wide)
      context.fillText(word, x, y + band / 2 + 16.7 * u)
  }
  for (let row = 0; row < rows; row++)
    strip('across ', width, row * step, (row % 2 ? 1 : -1) * time * 26 * u + row * 90 * u)

  for (let column = 0; column < columns; column++) {
    const x = column * step
    context.save()
    context.beginPath()
    for (let row = 0; row < rows; row++) {
      if ((row + column) % 2) continue
      context.fillStyle = PAPER
      context.fillRect(x - margin, row * step - 1, band + margin * 2, band + 2)
      context.rect(x, (row - 1) * step + band + margin, band, step * 2 - band - margin * 2)
    }
    context.clip()
    context.translate(x + band, 0)
    context.rotate(Math.PI / 2)
    strip('down ', height, 0, (column % 2 ? 1 : -1) * time * 20 * u + column * 70 * u)
    context.restore()
  }
})

// Figure: the words are drawn once in ink, and again in white inside each disc.
lettering('.figure-ground', (context, width, height, time) => {
  // The second word is 3.261 ems wide, so it runs from the first column to the last.
  const size = width / 3.262
  context.font = face(size)
  const words = (colour) => {
    context.fillStyle = colour
    spell(context, 'Figure', 0, size * 0.78, -0.045 * size)
    spell(context, 'Ground', 0, size * 1.72, -0.045 * size)
  }
  const radius = width * 0.2
  const discs = [
    [RED, width * (0.5 - 0.29 * Math.cos(time * 0.42)), height * (0.5 + 0.12 * Math.sin(time * 0.63))],
    [TEAL, width * (0.5 + 0.29 * Math.cos(time * 0.42 + 0.5)), height * (0.5 - 0.12 * Math.sin(time * 0.55))],
  ]
  const enter = ([, x, y]) => {
    context.beginPath()
    context.arc(x, y, radius, 0, Math.PI * 2)
    context.clip()
  }
  words(INK)
  for (const disc of discs) {
    context.save()
    enter(disc)
    context.fillStyle = disc[0]
    context.fillRect(0, 0, width, height)
    words(PAPER)
    context.restore()
  }
  context.save()
  discs.forEach(enter)
  context.fillStyle = INK
  context.fillRect(0, 0, width, height)
  words(PAPER)
  context.restore()
})

// Noon: every edge of the word is swept along the light, which gives the exact shadow of its outline.
{
  const outlines = (document.querySelector('.noon')?.dataset.outline ?? '')
    .split(';')
    .map((outline) => outline.split(' ').map((point) => point.split(',').map(Number)))

  canvas('.noon', (context, width, height, time) => {
    const row = context.canvas.parentElement.clientWidth
    const gutter = parseFloat(getComputedStyle(context.canvas).getPropertyValue('--gutter')) || 40
    const u = (row - gutter) / 1160
    const sun = Math.PI / 2 + 1.12 * Math.sin(time * 0.32)
    const long = 2400
    const [across, down] = [Math.cos(sun) * long, Math.sin(sun) * long]
    context.translate((width - 1160 * u) / 2, 425 * u)
    context.scale(u, u)
    context.fillStyle = RED
    context.beginPath()
    for (const outline of outlines) {
      outline.forEach(([x, y], n) => {
        const [nextX, nextY] = outline[(n + 1) % outline.length]
        // All drawn the same way round, so that where they overlap they add up instead of cancelling out.
        const corners = [
          [x, y],
          [nextX, nextY],
          [nextX + across, nextY + down],
          [x + across, y + down],
        ]
        if ((nextX - x) * down - (nextY - y) * across < 0) corners.reverse()
        corners.forEach((corner, k) => context[k ? 'lineTo' : 'moveTo'](...corner))
        context.closePath()
      })
    }
    context.fill()
    context.fillStyle = INK
    context.beginPath()
    for (const outline of outlines) {
      outline.forEach((point, n) => context[n ? 'lineTo' : 'moveTo'](...point))
      context.closePath()
    }
    context.fill()
  })
}

// Hours: a column for each hour and a line for each minute, filled as far as the day has got.
{
  const clock = document.querySelector('[data-clock]')
  const tell = () => {
    const now = new Date()
    clock.textContent = `It is ${now.toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })}.`
    setTimeout(tell, 60050 - (now % 60000))
  }
  if (clock) tell()

  canvas('.hours', (context, width, height, time) => {
    const now = new Date()
    const passed = (now.getHours() % 12) * 60 + now.getMinutes() + now.getSeconds() / 60
    const step = (width * 100) / 1160
    const wide = step * 0.6
    const pitch = height / 60
    for (let hour = 0; hour < 12; hour++) {
      for (let minute = 0; minute < 60; minute++) {
        const at = hour * 60 + minute
        const part = Math.min(1, Math.max(0, passed - at))
        const long = wide * (0.68 + 0.32 * Math.sin(minute * 0.19 + hour * 0.9 - time * 1.1))
        const x = hour * step + (wide - long) / 2
        const y = minute * pitch
        context.fillStyle = GRAY
        if (part < 1) context.fillRect(x, y, long, pitch * 0.6)
        context.fillStyle = INK
        if (part) context.fillRect(x, y, long * part, pitch * 0.6)
      }
    }
  })
}
