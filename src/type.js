// The plates made of letters. Like those in art.js, each does nothing if its element is not on the page.

import { canvas, ease, sequence, INK, PAPER, RED, TEAL } from './art.js'

const NAME = "'Inter Variable', Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
const face = (size, weight = 600) => `${weight} ${size}px ${NAME}`

// A canvas does not wait for the typeface by itself.
const ready = document.fonts.load(face(20)).catch(() => {})
const lettering = (...plate) => ready.then(() => canvas(...plate))

// Tracking: the first line is set tight and the last fills the row. The lines between decide how to get there.
lettering('.tracking', (context, width, height, time) => {
  const lines = 9
  const size = (width * 100) / 1160
  const letters = [...'Typegrid']
  context.font = face(size)
  const boxes = letters.map((letter) => context.measureText(letter))
  const gap = -0.045 * size
  const start = boxes[0].actualBoundingBoxLeft
  const last = boxes.at(-1)
  let x = start
  const tight = boxes.map((box) => {
    const place = x
    x += box.width + gap
    return place
  })
  const loose = (width - last.actualBoundingBoxRight - tight.at(-1)) / (letters.length - 1)
  const step = (height - size * 0.99) / (lines - 1)
  const bend = 1.35 ** (1.6 * Math.sin(time * 0.6))
  for (let line = 0; line < lines; line++) {
    const open = (line / (lines - 1)) ** bend
    letters.forEach((letter, n) => {
      context.fillStyle = n < 4 ? INK : RED
      context.fillText(letter, tight[n] + n * loose * open, size * 0.775 + line * step)
    })
  }
})

// Board: every few seconds each letter flips through a few others on its way to the next message.
{
  const messages = [
    ['Typegrid', 'Twelve', 'columns', 'one page', '2013'],
    ['Margin', '   Column', '      Gutter', '   Column', 'Margin'],
    ['Type', '  on a', '    grid', '      on a', '        page'],
    ['Flush left', 'ragged right', 'no hyphens', 'no rush', ''],
  ]
  const random = sequence(31)
  const alphabet = 'abcdefghijklmnopqrstuvwxyz'
  const flips = 6
  const passing = Array.from({ length: 60 * flips }, () => {
    const pick = random()
    return pick < 0.12 ? 'red' : pick < 0.24 ? 'teal' : alphabet[Math.floor(random() * 26)]
  })
  const stay = 6.5
  const speed = 0.13

  lettering(
    '.board',
    (context, width, height, time) => {
      const gap = (width * 5) / 1160
      const wide = (width - gap * 11) / 12
      const tall = (height - gap * 4) / 5
      context.font = face(tall * 0.72)
      context.textAlign = 'center'
      const turn = Math.floor(time / stay)
      const since = time - turn * stay

      const leaf = (letter, x, y) => {
        context.fillStyle = letter === 'red' ? RED : letter === 'teal' ? TEAL : INK
        context.fillRect(x, y, wide, tall)
        if (letter.length > 1) return
        context.fillStyle = PAPER
        context.fillText(letter, x + wide / 2, y + tall * 0.5 + tall * 0.72 * 0.33)
      }

      // One half of a leaf, squeezed toward the hinge as it falls.
      const half = (letter, x, y, top, squeeze) => {
        if (squeeze <= 0) return
        context.save()
        context.translate(0, y + tall / 2)
        context.scale(1, squeeze)
        context.beginPath()
        context.rect(x, top ? -tall / 2 : 0, wide, tall / 2)
        context.clip()
        leaf(letter, x, -tall / 2)
        context.restore()
      }

      for (let row = 0; row < 5; row++) {
        const before = messages[turn % messages.length][row].padEnd(12)
        const after = messages[(turn + 1) % messages.length][row].padEnd(12)
        for (let column = 0; column < 12; column++) {
          const x = column * (wide + gap)
          const y = row * (tall + gap)
          const n = row * 12 + column
          const at = (since - 0.4 - column * 0.09 - row * 0.22) / speed
          const from = Math.floor(at)
          const same = before[column] === after[column]
          const letter = (flip) =>
            flip <= 0 ? before[column] : flip >= flips ? after[column] : passing[n * flips + flip]
          if (same || from < 0 || from >= flips) {
            leaf(letter(same ? 0 : from), x, y)
          } else {
            const fall = at - from
            half(letter(from + 1), x, y, true, 1)
            half(letter(from), x, y, false, 1)
            half(letter(from), x, y, true, 1 - fall * 2)
            half(letter(from + 1), x, y, false, fall * 2 - 1)
          }
          context.fillStyle = PAPER
          context.fillRect(x, y + tall / 2 - gap / 5, wide, gap / 2.5)
        }
      }
      context.textAlign = 'start'
    },
    5,
  )
}

// Crops: letter, background, colour, across, down, size, and column and row for the large ones.
// Places and sizes are in hundredths of the frame.
{
  const element = document.querySelector('.crops')
  const frames = [
    ['g', '--red', '--paper', 6, -30, 210, '1 / 1 / 3 / 3'],
    ['T', '--pale-teal', '--ink', 34, 40, 200],
    ['y', '--teal', '--paper', -14, 2, 230],
    ['&', '--red', '--ink', 12, 26, 210],
    ['e', '--ink', '--red', -36, -14, 250],
    ['a', '--ink', '--paper', 28, -26, 230, '2 / 3 / 4 / 5'],
    ['s', '--sheet', '--ink', 10, -34, 240],
    ['Q', '--pale-red', '--red', -44, -46, 230],
    ['p', '--teal', '--ink', 40, -52, 240],
    ['k', '--pale-red', '--ink', -26, 20, 230],
    ['R', '--teal', '--ink', 26, 24, 230, '3 / 5 / 5 / 7'],
    ['r', '--sheet', '--red', 8, 6, 280],
    ['d', '--red', '--paper', -34, 30, 240],
    ['i', '--pale-teal', '--ink', 0, 40, 260],
    ['S', '--red', '--ink', 32, 30, 230],
  ]
  frames.forEach(([letter, back, front, x, y, size, area], n) => {
    if (!element) return
    const frame = document.createElement('i')
    frame.dataset.letter = letter
    const large = Boolean(area)
    if (large) frame.style.gridArea = area
    for (const [name, value] of Object.entries({
      '--n': n,
      '--back': `var(${back}, #f3f3f3)`,
      '--front': `var(${front})`,
      '--x': `${x}cqw`,
      '--y': `${y}cqw`,
      '--size': `${size}cqw`,
      '--far': large ? '5cqw' : '9cqw',
    }))
      frame.style.setProperty(name, value)
    element.append(frame)
  })
}

// Shade: a field of letters, lit from a point that circles it. Darkness is weight, from 100 to 600.
lettering('.shade', (context, width, height, time) => {
  const columns = width > 700 ? 84 : 52
  const step = width / columns
  const lines = Math.floor(height / (step * 1.15))
  const drop = height / lines
  const size = step * 1.42
  const radius = height * 0.5
  const light = [Math.cos(time * 0.5) * 0.62, -0.5 + 0.25 * Math.sin(time * 0.5), 0.62]
  const strength = Math.hypot(...light)
  const weights = new Map()
  for (let line = 0; line < lines; line++) {
    for (let column = 0; column < columns; column++) {
      const x = (column + 0.5) * step
      const y = (line + 0.5) * drop
      const across = (x - width / 2) / radius
      const down = (y - height / 2) / radius
      const inside = 1 - across * across - down * down
      if (inside <= 0) continue
      const lit = (across * light[0] + down * light[1] + Math.sqrt(inside) * light[2]) / strength
      const weight = 600 - Math.round(Math.max(0, lit) * 10) * 50
      const letter = 'Typegrid'[(column + line * 3) % 8]
      if (!weights.has(weight)) weights.set(weight, [])
      weights.get(weight).push([letter, x, y + size * 0.3])
    }
  }
  context.fillStyle = INK
  context.textAlign = 'center'
  for (const [weight, letters] of weights) {
    context.font = face(size, weight)
    for (const letter of letters) context.fillText(...letter)
  }
  context.textAlign = 'start'
})

// Across: in every column a letter and its twin divide the height between them.
lettering('.across', (context, width, height, time) => {
  const wide = document.querySelector('.overlay i')?.getBoundingClientRect().width || width * 0.052
  const step = (width - wide) / 11
  const gap = width * 0.014
  context.font = face(400)
  ;[...'Twelveacross'].forEach((letter, n) => {
    const box = context.measureText(letter)
    const tall = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent
    const across = box.actualBoundingBoxLeft + box.actualBoundingBoxRight
    const share = 0.5 + 0.36 * Math.sin(n * 0.62 - time * 0.8)
    const upper = (height - gap) * ease(share)
    for (const [top, high, colour] of [
      [0, upper, n < 6 ? RED : TEAL],
      [upper + gap, height - gap - upper, INK],
    ]) {
      context.save()
      context.translate(n * step, top)
      context.scale(wide / across, high / tall)
      context.fillStyle = colour
      context.fillText(letter, box.actualBoundingBoxLeft, box.actualBoundingBoxAscent)
      context.restore()
    }
  })
})
