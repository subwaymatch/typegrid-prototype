// The plates made of letters. Like those in art.js, each does nothing if its element is not on the page.

import { canvas, ease, follow, pageColumns, sequence, INK, PALE_RED, PAPER, RED, TEAL } from './art.js'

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

// Basket: seven bands of text cross twelve others, and every second crossing goes underneath.
lettering('.basket', (context, width, height, time) => {
  const u = width / 1160
  const [band, step, margin] = [60 * u, 100 * u, 6 * u]
  const [rows, columns] = [7, 12]
  context.font = face(46 * u)
  const strip = (word, colour, length, y, shift) => {
    const wide = context.measureText(word).width
    context.fillStyle = colour
    context.fillRect(0, y, length, band)
    context.fillStyle = INK
    for (let x = (((shift % wide) + wide) % wide) - wide; x < length; x += wide)
      context.fillText(word, x, y + band / 2 + 16.7 * u)
  }
  for (let row = 0; row < rows; row++)
    strip('across ', RED, width, row * step, (row % 2 ? 1 : -1) * time * 26 * u + row * 90 * u)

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
    strip('down ', TEAL, height, 0, (column % 2 ? 1 : -1) * time * 20 * u + column * 70 * u)
    context.restore()
  }
})

// Modules: three squares by five for every letter. A 1, 2, 3 or 4 is a square with its top left,
// top right, bottom right or bottom left corner rounded, and o is one rounded all the way.
{
  const letters = `1#2#.#####.##.# ##2#.###2#.###3 1###..#..#..4## ##2#.##.##.###3 1###..##.#..4## 1###..##.#..#..
    1###..#.##.#4## #.##.#####.##.# .o..#..#..#..#. ..#..#..##.#4#3 #.##.3##.#.2#.# #..#..#..#..4##
    2.1#######.##.# ##2#.##.##.##.# 1#2#.##.##.#4#3 ##2#.###3#..#.. 1#2#.##.#4#3..# ##2#.###3#.2#.#
    1###..4#2..###3 ###.#..#..#..#. #.##.##.##.#4#3 #.##.##.#4.3.#. #.##.#######3.4 #.#4.3.#.1.2#.#
    #.##.#4#3.#..#. ###..3.#.1..### 1#2#.##.##.#4#3 ##..#..#..#.### ##2..#1#3#..4## ##2..#.##..###3
    #.##.#4##..#..# ####..##2..###3 1###..##2#.#4#3 ###..#..3.#..#. 1#2#.#####.#4#3 1#2#.#4##..###3`
    .trim()
    .split(/\s+/)
  const corners = { 1: [1, 0, 0, 0], 2: [0, 1, 0, 0], 3: [0, 0, 1, 0], 4: [0, 0, 0, 1], o: [0.5, 0.5, 0.5, 0.5] }

  canvas('.modules', (context, width, height, time) => {
    const side = (width * 25) / 1160
    const step = (width - side * 3) / 11
    const drop = (height - side * 5) / 2
    letters.forEach((letter, n) => {
      const column = n % 12
      const row = Math.floor(n / 12)
      // The corners tighten to squares and round again as a wave goes by.
      const round = 0.32 + 0.68 * ease(0.5 + 0.5 * Math.cos(time * 1.3 - column * 0.55 - row * 0.9))
      context.fillStyle = [RED, INK, TEAL][(column + row * 2) % 3]
      context.beginPath()
      for (let place = 0; place < 15; place++) {
        const module = letter[place]
        if (module === '.') continue
        const x = column * step + (place % 3) * side
        const y = row * drop + Math.floor(place / 3) * side
        const radii = corners[module]?.map((corner) => corner * side * round)
        if (radii) {
          context.roundRect(x, y, side + 0.4, side + 0.4, radii)
          continue
        }
        // Whole squares next to each other are drawn as one.
        let run = 1
        while ((place + run) % 3 && letter[place + run] === '#') run++
        context.rect(x, y, side * run + 0.4, side + 0.4)
        place += run - 1
      }
      context.fill()
    })
  })
}

// Echo: the same word stroked wider and wider, from the outside in.
lettering('.echo', (context, width, height, time) => {
  const { step } = pageColumns(context, width)
  const size = (step * 7.4) / 2.28
  const track = -0.045 * size
  const gap = Math.max(13, step * 0.36)
  const colours = [RED, PAPER, INK, PAPER, TEAL, PAPER]
  context.font = face(size)
  context.lineJoin = 'round'
  const wide = spell(context, 'Echo', 0, 0, track, null)
  const x = (width - wide) / 2
  const y = height / 2 + size * 0.36
  const count = Math.ceil(Math.hypot(x + size * 0.1, height * 0.36) / gap) + 1
  const beat = time * 0.55
  const turn = Math.floor(beat)
  const colour = (n) => colours[(((n - turn) % 6) + 6) % 6]
  context.fillStyle = colour(count + 1)
  context.fillRect(0, 0, width, height)
  for (let n = count; n >= 0; n--) {
    context.strokeStyle = colour(n)
    context.lineWidth = (n + beat - turn) * gap * 2
    spell(context, 'Echo', x, y, track, 'strokeText')
  }
  context.fillStyle = INK
  spell(context, 'Echo', x, y, track)
})

// Figure: the words are drawn once in ink, and again in white inside each disc.
lettering('.figure-ground', (context, width, height, time) => {
  const size = width / 3.21
  context.font = face(size)
  const words = (colour) => {
    context.fillStyle = colour
    spell(context, 'Figure', 0, size * 0.78, -0.045 * size)
    spell(context, 'ground', 0, size * 1.72, -0.045 * size)
  }
  const radius = width * 0.205
  const discs = [
    [RED, width * (0.5 - 0.29 * Math.cos(time * 0.42)), height * (0.5 + 0.17 * Math.sin(time * 0.63))],
    [TEAL, width * (0.5 + 0.29 * Math.cos(time * 0.42 + 0.5)), height * (0.5 - 0.17 * Math.sin(time * 0.55))],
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

// Pixels: how much of each square a letter covers decides how large that square is drawn.
{
  const grids = [6, 9, 13, 20, 32, 48]
  const colours = [RED, INK, TEAL, INK, TEAL, RED]
  const letters = [...'Typegrid']
  let covered = null

  const measure = () => {
    const sheet = document.createElement('canvas')
    const side = (sheet.width = sheet.height = 288)
    const context = sheet.getContext('2d', { willReadFrequently: true })
    context.font = face(side * 0.96)
    return letters.map((letter) => {
      const box = context.measureText(letter)
      context.clearRect(0, 0, side, side)
      const left = (side - box.actualBoundingBoxRight - box.actualBoundingBoxLeft) / 2
      context.fillText(letter, left + box.actualBoundingBoxLeft, side * 0.775)
      const { data } = context.getImageData(0, 0, side, side)
      return grids.map((count) => {
        const sums = new Float32Array(count * count)
        for (let y = 0; y < side; y++)
          for (let x = 0; x < side; x++)
            sums[Math.floor((y * count) / side) * count + Math.floor((x * count) / side)] +=
              data[(y * side + x) * 4 + 3]
        return sums.map((sum) => Math.sqrt(sum / 255 / (side / count) ** 2))
      })
    })
  }

  lettering('.pixels', (context, width, height, time) => {
    covered ??= measure()
    const gap = (width * 40) / 1160
    const side = (width - gap * 2) / 3
    const beat = time / 2.6
    const now = Math.floor(beat) % letters.length
    const next = (now + 1) % letters.length
    grids.forEach((count, n) => {
      const left = (n % 3) * (side + gap)
      const top = Math.floor(n / 3) * (side + gap)
      const move = ease(Math.min(1, Math.max(0, ((beat % 1) - 0.62 + n * 0.03) / 0.32)))
      const pitch = side / count
      context.fillStyle = colours[n]
      context.beginPath()
      for (let place = 0; place < count * count; place++) {
        const part = covered[now][n][place] * (1 - move) + covered[next][n][place] * move
        if (part < 0.08) continue
        const square = pitch * part * (count > 20 ? 1.02 : 0.96)
        context.rect(
          left + ((place % count) + 0.5) * pitch - square / 2,
          top + (Math.floor(place / count) + 0.5) * pitch - square / 2,
          square,
          square,
        )
      }
      context.fill()
    })
  })
}

// Drum: sixteen strips around a cylinder, seen from the front.
lettering('.drum', (context, width, height, time) => {
  const messages = ['Twelve columns', 'eleven gutters', 'two margins', 'one page']
  const colours = [RED, PAPER, TEAL, PAPER]
  const strips = 16
  const angle = (Math.PI * 2) / strips
  const radius = height / 2
  const size = angle * radius * 0.8
  context.font = face(size)
  for (let n = 0; n < strips; n++) {
    const middle = ((((n * angle - time * 0.24) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI
    if (Math.abs(middle) > Math.PI / 2 + angle / 2) continue
    const from = Math.max(-Math.PI / 2, middle - angle / 2)
    const to = Math.min(Math.PI / 2, middle + angle / 2)
    const top = radius + Math.sin(from) * radius
    const bottom = radius + Math.sin(to) * radius
    context.fillStyle = colours[n % 4]
    context.fillRect(0, top, width, bottom - top + 0.5)
    context.save()
    context.beginPath()
    context.rect(0, top, width, bottom - top)
    context.clip()
    context.translate(size * 0.2, radius + Math.sin(middle) * radius)
    context.scale(1, Math.max(0.001, Math.cos(middle)))
    context.fillStyle = INK
    spell(context, messages[n % 4], 0, size * 0.3638, -0.045 * size)
    context.restore()
  }
})

// Rosettes: overlapping petals multiply, so the pattern inside each flower draws itself.
lettering('.rosettes', (context, width, height, time) => {
  const u = width / 1160
  const flowers = [...'aRy&5gfSk2eQ']
  const petals = [[RED, TEAL], [INK, RED], [TEAL, TEAL], [RED, RED], [TEAL, INK], [RED, TEAL]]
  const size = 130 * u
  context.font = face(size)
  context.textAlign = 'center'
  context.globalCompositeOperation = 'multiply'
  flowers.forEach((letter, n) => {
    const x = (130 + (n % 4) * 300) * u
    const y = (130 + Math.floor(n / 4) * 300) * u
    const foot = (22 + 14 * Math.sin(time * 0.6 + n * 1.1)) * u
    for (let petal = 0; petal < 12; petal++) {
      context.save()
      context.translate(x, y)
      context.rotate((petal / 12) * Math.PI * 2 + (n % 2 ? -1 : 1) * time * 0.12)
      context.fillStyle = petals[(n * 5) % 6][petal % 2]
      context.fillText(letter, 0, -foot)
      context.restore()
    }
  })
  context.textAlign = 'start'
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

// Lens: letters under the glass grow, and the ones around them make room.
{
  const point = follow('.lens', (width, height, time) => [
    width * (0.5 + 0.28 * Math.sin(time * 0.37)),
    height * (0.5 + 0.12 * Math.sin(time * 0.59 + 1)),
  ])
  const strength = 2.4

  lettering('.lens', (context, width, height, time) => {
    const [x, y] = point(time)
    const columns = width > 700 ? 40 : 24
    const step = width / columns
    const rows = Math.round(height / step)
    const drop = height / rows
    const radius = Math.min(width * 0.22, height * 0.37)
    context.textAlign = 'center'
    // Whole sizes only, so that the typeface is changed as seldom as possible.
    let set = 0
    const put = (letter, left, top, size) => {
      const whole = Math.max(4, Math.round(size))
      if (whole !== set) context.font = face((set = whole), size > step * 0.75 ? 600 : 400)
      context.fillText(letter, left, top + whole * 0.3638)
    }
    context.fillStyle = INK
    const under = []
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const letter = String.fromCharCode(97 + ((column + row * 7) % 26))
        const left = (column + 0.5) * step
        const top = (row + 0.5) * drop
        const distance = Math.hypot(left - x, top - y) / radius
        if (distance < 1) under.push([letter, left - x, top - y, distance])
        else put(letter, left, top, step * 0.62)
      }
    }
    context.save()
    context.beginPath()
    context.arc(x, y, radius, 0, Math.PI * 2)
    context.clip()
    context.fillStyle = RED
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    context.fillStyle = PAPER
    under.sort((a, b) => b[3] - a[3])
    for (const [letter, left, top, distance] of under) {
      const spread = (1 + strength) / (1 + strength * distance)
      put(letter, x + left * spread, y + top * spread, step * 0.62 * spread ** 1.5 * (1 + strength) ** -0.12)
    }
    context.restore()
    context.textAlign = 'start'
  })
}

// Concertina: twelve panels of one sheet, each leaned the other way from the last.
lettering('.concertina', (context, width, height, time) => {
  const panels = 12
  const part = width / panels
  const tall = height * 0.74
  const size = (width * 0.95) / 3.9
  context.font = face(size)
  const wide = spell(context, 'Typegrid', 0, 0, -0.045 * size, null)
  const folds = Array.from({ length: panels }, (_, n) => 0.56 + 0.4 * Math.sin(time * 0.8 - n * 0.42))
  const unit = width / folds.reduce((sum, fold) => sum + Math.cos(fold), 0)
  const deep = (height - tall) / 2
  const edge = (n) => {
    const fold = ((folds[n - 1] ?? folds[0]) + (folds[n] ?? folds.at(-1))) / 2
    return deep + (n % 2 ? 1 : -1) * deep * (Math.sin(fold) / Math.sin(0.96))
  }
  let x = 0
  folds.forEach((fold, n) => {
    const narrow = Math.cos(fold) * unit
    context.save()
    context.transform(narrow / part, (edge(n + 1) - edge(n)) / part, 0, 1, x, edge(n))
    context.beginPath()
    context.rect(0, 0, part + 0.6, tall)
    context.clip()
    context.fillStyle = RED
    context.fillRect(0, 0, part + 1, tall)
    context.fillStyle = PAPER
    spell(context, 'Typegrid', (width - wide) / 2 - n * part, tall / 2 + size * 0.29, -0.045 * size)
    if (n % 2) {
      context.fillStyle = `rgb(17 17 17 / ${0.3 * Math.sin(fold)})`
      context.fillRect(0, 0, part + 1, tall)
    }
    context.restore()
    x += narrow
  })
})

// Engraving: the name goes by behind forty-four lines, which swell wherever it covers them.
{
  const lines = 44
  const grain = 4
  let cover = null
  let across = 0
  let sized = ''

  lettering('.engraving', (context, width, height, time) => {
    const pitch = height / lines
    const size = height * 0.86
    if (sized !== `${width} ${height}`) {
      sized = `${width} ${height}`
      const sheet = document.createElement('canvas')
      const mask = sheet.getContext('2d', { willReadFrequently: true })
      mask.font = face(size)
      const wide = spell(mask, 'Typegrid', 0, 0, -0.04 * size, null) + size * 0.5
      across = sheet.width = Math.ceil(wide / grain)
      sheet.height = lines
      mask.scale(1 / grain, 1 / pitch)
      mask.font = face(size)
      spell(mask, 'Typegrid', size * 0.25, height * 0.5 + size * 0.29, -0.04 * size)
      const { data } = mask.getImageData(0, 0, across, lines)
      cover = new Float32Array(across * lines).map((_, n) => data[n * 4 + 3] / 255)
    }
    const shift = (time * 46 + across * grain * 0.02) / grain
    const from = Math.floor(shift)
    const slip = (shift - from) * grain
    const points = Math.ceil(width / grain) + 2
    const thick = (line, n) => {
      const at = (step) => cover[line * across + ((((from + n + step) % across) + across) % across)]
      const covered = (at(-1) + at(0) * 2 + at(1)) / 4
      return pitch * (0.07 + 0.36 * covered)
    }
    context.fillStyle = INK
    context.beginPath()
    for (let line = 0; line < lines; line++) {
      const y = (line + 0.5) * pitch
      for (let n = 0; n < points; n++) context[n ? 'lineTo' : 'moveTo'](n * grain - slip, y - thick(line, n))
      for (let n = points - 1; n >= 0; n--) context.lineTo(n * grain - slip, y + thick(line, n))
      context.closePath()
    }
    context.fill()
  })
}

// Hours: a column for each hour and a line for each minute, filled as far as the day has got.
{
  const caption = document.querySelector('[data-clock]')
  const said = caption?.textContent
  const tell = () => {
    const now = new Date()
    if (caption)
      caption.textContent = `${said} It is ${now.toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })}.`
    setTimeout(tell, 60050 - (now % 60000))
  }
  if (caption) tell()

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
        context.fillStyle = PALE_RED
        if (part < 1) context.fillRect(x, y, long, pitch * 0.6)
        context.fillStyle = part < 1 ? TEAL : RED
        if (part) context.fillRect(x, y, long * part, pitch * 0.6)
      }
    }
  })
}
