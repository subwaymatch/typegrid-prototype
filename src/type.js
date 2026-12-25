// The plates made of letters. Like those in art.js, each does nothing if its element is not on the page.

import { canvas, GRAY, INK, PAPER, RED, TEAL } from './art.js'

const NAME = "'Inter Variable', Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
const face = (size, weight = 600) => `${weight} ${size}px ${NAME}`

// A canvas does not wait for the typeface by itself.
const ready = document.fonts.load(face(20)).catch(() => {})
const lettering = (...plate) => ready.then(() => canvas(...plate))

// Where the ink of a semibold letter begins and ends, in ems. These are the typeface's own numbers,
// because browsers round what they measure, and at these sizes that is several pixels.
const INKED = {
  F: [0.0731, 0.5389],
  G: [0.0504, 0.6959],
  L: [0.0731, 0.525],
  M: [0.0731, 0.8492],
  e: [0.0434, 0.55],
  d: [0.0434, 0.557],
  s: [0.0429, 0.5084],
}

// Sets a word letter by letter, because not every browser can track text on a canvas.
// Gives back its width from the first letter's left edge to the last one's right edge.
function spell(context, word, x, y, size, draw = true) {
  let at = -INKED[word[0]][0] * size
  let end = 0
  context.font = face(size)
  for (const letter of word) {
    if (draw) context.fillText(letter, x + at, y)
    if (INKED[letter]) end = at + INKED[letter][1] * size
    at += context.measureText(letter).width - 0.045 * size
  }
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
    spell(context, 'Figure', 0, size * 0.78, size)
    spell(context, 'Ground', 0, size * 1.72, size)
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

// Less and more: twelve slats, each with one word on the front and the other on the back.
lettering('.slats', (context, width, height, time) => {
  const dots = context.canvas.width / width
  const count = 12
  const edge = (n) => Math.round((n / count) * width * dots) / dots
  const inset = width * 0.036
  const word = (text, left, right) => {
    const size = ((right - left) / spell(context, text, 0, 0, 200, false)) * 200
    return () => spell(context, text, left, height / 2 + size * 0.364, size)
  }
  const less = word('Less', 0, width)
  const more = word('More', inset, width - inset)
  const paint = (black) => {
    if (black) {
      context.fillStyle = INK
      context.fillRect(-1, 0, width + 2, height)
    }
    context.fillStyle = black ? PAPER : INK
    ;(black ? more : less)()
  }
  // Ten seconds for a turn there and a turn back, with a rest after each.
  const turn = (time / 5) % 2
  const back = turn >= 1
  for (let n = 0; n < count; n++) {
    const part = Math.min(1, Math.max(0, (turn % 1) * 2.6 - n * 0.075))
    const turned = part * part * (3 - 2 * part)
    const [from, to] = [edge(n), edge(n + 1)]
    const middle = to - (to - from) * turned
    for (const [black, start, end] of [
      [back, from, middle],
      [!back, middle, to],
    ]) {
      if (end - start < 0.01) continue
      context.save()
      context.beginPath()
      context.rect(start, 0, end - start, height)
      context.clip()
      context.translate(start, 0)
      context.scale((end - start) / (to - from), 1)
      context.translate(-from, 0)
      paint(black)
      context.restore()
    }
  }
})

// Runaround: an essay set again for every frame, in whatever room the disc leaves it.
{
  const element = document.querySelector('.runaround')
  const essay = [...(element?.querySelectorAll('p') ?? [])].map((text) => text.textContent.trim().split(/\s+/))
  const wide = new Map()

  lettering('.runaround', (context, width, height, time) => {
    const [size, line, air] = [17, 25, 14]
    context.font = face(size, 400)
    const measure = (word) => {
      if (!wide.has(word)) wide.set(word, context.measureText(word).width)
      return wide.get(word)
    }
    const space = measure(' ')
    const gutter = parseFloat(getComputedStyle(element).getPropertyValue('--gutter')) || 40
    const count = innerWidth >= 1000 ? 3 : innerWidth >= 768 ? 2 : 1
    const column = (width - gutter * (count - 1)) / count
    const lines = Math.floor(height / line)
    const radius = Math.min(height * 0.29, width * 0.21)
    const x = width * (0.5 - 0.34 * Math.cos(time * 0.21))
    const y = height * (0.5 + 0.2 * Math.sin(time * 0.33))

    context.fillStyle = RED
    context.beginPath()
    context.arc(x, y, radius, 0, Math.PI * 2)
    context.fill()
    context.fillStyle = INK

    // The free places in reading order: down each column, and past the disc on both sides.
    const places = []
    for (let c = 0; c < count; c++)
      for (let n = 0; n < lines; n++) {
        const [left, right] = [c * (column + gutter), c * (column + gutter) + column]
        const nearest = Math.min(Math.max(y, n * line), n * line + 17)
        const chord = Math.sqrt(Math.max(0, (radius + air) ** 2 - (nearest - y) ** 2))
        const free = chord ? [[left, Math.min(right, x - chord)], [Math.max(left, x + chord), right]] : [[left, right]]
        for (const [from, to] of free) if (to - from > (count > 1 ? 58 : 100)) places.push([from, to, n * line + 12.5])
      }

    // On a phone the essay keeps its first, fourth and last paragraphs.
    const words = essay.filter((_, n) => count > 1 || [0, 3, 5].includes(n))
    let place = 0
    words.forEach((paragraph, p) => {
      let first = 0
      let indent = p ? line : 0
      while (first < paragraph.length && place < places.length) {
        const [from, to, base] = places[place++]
        let last = first
        let length = indent
        while (last < paragraph.length && from + length + measure(paragraph[last]) <= to) length += measure(paragraph[last++]) + space
        if (last === first) continue
        // Lines are set to the full measure, unless that would tear them apart.
        const spare = to - from - (length - space)
        const extra = last < paragraph.length && last - first > 1 ? spare / (last - first - 1) : 0
        let at = from + indent
        for (; first < last; first++) {
          context.fillText(paragraph[first], at, base)
          at += measure(paragraph[first]) + space + (extra < 13 ? extra : 0)
        }
        indent = 0
      }
    })
  })
}

// Promise: a wind of weight passes over three lines.
lettering('.promise', (context, width, height, time) => {
  const size = width / 7.14
  const lines = ['The grid system', 'is an aid, not', 'a guarantee.']
  context.fillStyle = INK
  lines.forEach((text, row) => {
    let at = 0
    ;[...text].forEach((letter, n) => {
      const wave = 0.5 + 0.5 * Math.sin((at / width) * 5.2 + row * 0.75 - time * 0.9)
      context.font = face(size, 100 + Math.round(wave ** 1.4 * 50) * 10)
      const box = context.measureText(letter)
      if (!n) at = box.actualBoundingBoxLeft
      context.fillText(letter, at, size * (0.762 + row * 0.98))
      at += box.width - 0.045 * size
    })
  })
})

// Score: the first four bars of Bach's Prelude in C, a row for each key and a column for each sixteenth.
{
  const bars = [
    [60, 64, 67, 72, 76],
    [60, 62, 69, 74, 77],
    [59, 62, 67, 74, 77],
    [60, 64, 67, 72, 76],
  ]
  // In each half of a bar two notes are held, and the other three are played twice above them.
  const notes = bars.flatMap((keys, bar) =>
    [0, 8].flatMap((half) =>
      [[0, 8], [1, 7], [2, 1], [3, 1], [4, 1], [2, 1], [3, 1], [4, 1]].map(([key, length], n) => [bar * 16 + half + n, length, keys[key]]),
    ),
  )

  canvas('.score', (context, width, height, time) => {
    const steps = width > 600 ? 64 : 32
    const [cell, row] = [width / steps, height / 19]
    const gap = Math.max(1, cell * 0.16)
    const now = (time * 4.6) % (steps + 10)
    for (const [start, length, key] of notes) {
      if (start >= steps) continue
      const shape = [start * cell + (start ? gap : 0), (77 - key) * row + row * 0.1, length * cell - (start ? gap : 0), row * 0.8]
      const played = now >= start + length
      context.fillStyle = GRAY
      context.fillRect(...shape)
      if (now < start) continue
      context.fillStyle = played ? INK : RED
      context.globalAlpha = Math.min(1, Math.max(0, (steps + 10 - now) / 4))
      context.fillRect(...shape)
      context.globalAlpha = 1
    }
  })
}
