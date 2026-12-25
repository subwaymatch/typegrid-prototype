// The decorative plates. Each one looks for its own element and does nothing without it,
// so a plate can be taken off the page by deleting its section from index.html.

export const RED = '#ee4432'
export const TEAL = '#10decd'
export const PALE_RED = '#fbd0cb'
const PALE_TEAL = '#c3f6f2'
export const GRAY = '#d9d9d9'
export const INK = '#111'
export const PAPER = '#fff'

const still = matchMedia('(prefers-reduced-motion: reduce)')

function svg(name, attributes = {}) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name)
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value)
  return node
}

// Where the page's columns fall inside a canvas as wide as the window.
export function pageColumns(context, width) {
  const row = context.canvas.parentElement.clientWidth
  return { step: row / 12, left: (width - row) / 2 }
}

// Repeated parts: <div data-repeat="12"> gets twelve <i>, numbered with --n.
for (const element of document.querySelectorAll('[data-repeat]')) {
  for (let n = 0; n < +element.dataset.repeat; n++) {
    const part = document.createElement('i')
    part.style.setProperty('--n', n)
    element.append(part)
  }
}

// Calls back when the element comes near the screen, leaves it, or the motion setting changes.
export function whileNear(element, change) {
  let near = false
  const update = () => change(near && !still.matches)
  new IntersectionObserver(
    ([entry]) => {
      near = entry.isIntersecting
      update()
    },
    { rootMargin: '10%' },
  ).observe(element)
  still.addEventListener('change', update)
}

// A canvas that redraws only while it is near the screen, and holds one frame otherwise.
// If the computer cannot keep up, it draws fewer pixels rather than fewer frames.
export function canvas(selector, paint, time = 4) {
  const element = document.querySelector(selector)
  if (!element) return
  const context = element.getContext('2d')
  let width = 0
  let height = 0
  let last = 0
  let frame = 0
  let late = 0
  let density = Math.min(devicePixelRatio, 2)

  const resize = () => {
    element.width = Math.round(width * density)
    element.height = Math.round(height * density)
  }

  const render = () => {
    const scale = element.width / width
    context.setTransform(scale, 0, 0, scale, 0, 0)
    context.globalCompositeOperation = 'source-over'
    context.clearRect(0, 0, width, height)
    paint(context, width, height, time)
  }

  const tick = (now) => {
    late = now - last > 40 ? late + 1 : Math.max(0, late - 1)
    if (late > 20 && density > 1) {
      density = Math.max(1, density * 0.75)
      late = 0
      resize()
    }
    time += Math.min(now - last, 50) / 1000
    last = now
    render()
    frame = requestAnimationFrame(tick)
  }

  new ResizeObserver(([entry]) => {
    width = entry.contentRect.width
    height = entry.contentRect.height
    if (!width || !height) return
    resize()
    render()
  }).observe(element)

  whileNear(element, (run) => {
    cancelAnimationFrame(frame)
    if (!run) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  })
}

// The pointer while it is over an element, and otherwise a point that wanders by itself.
// It is followed at a distance, so that it never jumps, and equally fast at any frame rate.
export function follow(selector, wander) {
  const element = document.querySelector(selector)
  let pointer = null
  let target = null
  let last = 0
  element?.addEventListener('pointermove', (event) => {
    const box = element.getBoundingClientRect()
    pointer = [event.clientX - box.left, event.clientY - box.top]
  })
  element?.addEventListener('pointerleave', () => (pointer = null))
  return (time) => {
    const part = 1 - Math.exp((last - time) * 4)
    last = time
    const goal = pointer ?? wander(element.clientWidth, element.clientHeight, time)
    target = target ? target.map((value, axis) => value + (goal[axis] - value) * part) : goal
    return target
  }
}

// Fold: a chequerboard whose columns close up around a line that wanders from side to side.
canvas('.fold', (context, width, height, time) => {
  const rows = 12
  const columns = width > 700 ? 56 : 28
  const centre = columns * (0.5 + 0.3 * Math.sin(time * 0.32))
  const widths = Array.from({ length: columns }, (_, n) => {
    const distance = (n + 0.5 - centre) / (columns * 0.3)
    return 1 - 0.94 * Math.exp(-distance * distance)
  })
  const unit = width / widths.reduce((sum, value) => sum + value, 0)
  const tall = height / rows
  context.fillStyle = INK
  let x = 0
  widths.forEach((value, column) => {
    for (let row = column % 2; row < rows; row += 2) context.fillRect(x, row * tall, value * unit, tall)
    x += value * unit
  })
})

// Needles: every line turns to face the pointer, or a slow wandering point when there is none.
{
  const point = follow('.needles', (width, height, time) => [
    width * (0.5 + 0.34 * Math.sin(time * 0.43)),
    height * (0.5 + 0.34 * Math.sin(time * 0.71 + 1)),
  ])

  canvas('.needles', (context, width, height, time) => {
    const target = point(time)
    const columns = width > 700 ? 36 : 14
    const pitch = width / columns
    const rows = Math.ceil(height / pitch)
    const offset = (height - rows * pitch) / 2
    context.strokeStyle = PAPER
    context.lineWidth = pitch * 0.15
    context.beginPath()
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const x = (column + 0.5) * pitch
        const y = offset + (row + 0.5) * pitch
        const dx = target[0] - x
        const dy = target[1] - y
        const distance = Math.hypot(dx, dy) || 1
        const half = (pitch * (0.16 + 0.72 * Math.min(1, distance / (width * 0.32)))) / 2
        context.moveTo(x - (dx / distance) * half, y - (dy / distance) * half)
        context.lineTo(x + (dx / distance) * half, y + (dy / distance) * half)
      }
    }
    context.stroke()
  })
}

// Blocks: twelve by twelve columns standing on a floor, with a wave passing through them.
canvas('.blocks', (context, width, height, time) => {
  const count = 12
  const across = width / (count * 2)
  const down = across / 2
  const foot = 0.8
  const base = height - count * 2 * down
  const face = (colour, points) => {
    context.beginPath()
    points.forEach(([x, y]) => context.lineTo(x, y))
    context.closePath()
    context.fillStyle = colour
    context.fill()
  }
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      const distance = Math.hypot(row - 5.5, column - 5.5)
      const tall = base * (0.12 + 0.86 * (0.5 + 0.5 * Math.sin(distance * 0.6 - time * 0.9)))
      const x = width / 2 + (column - row) * across
      const y = base + (column + row + 1) * down
      const a = across * foot
      const b = down * foot
      face(RED, [[x - a, y - tall], [x, y + b - tall], [x, y + b], [x - a, y]])
      face(INK, [[x + a, y - tall], [x, y + b - tall], [x, y + b], [x + a, y]])
      face(TEAL, [[x, y - b - tall], [x + a, y - tall], [x, y + b - tall], [x - a, y - tall]])
    }
  }
})

// Loose: the page's twelve columns printed in both colours, drifting apart on the way down.
canvas('.loose', (context, width, height, time) => {
  const { step, left } = pageColumns(context, width)
  const wide = document.querySelector('.overlay i').getBoundingClientRect().width || step * 0.6
  context.globalCompositeOperation = 'multiply'
  for (const [colour, side] of [[RED, 1], [TEAL, -1]]) {
    context.fillStyle = colour
    for (let column = 0; column < 12; column++) {
      const centre = (y) => {
        const slack = Math.max(0, y / height - 0.12) ** 1.7
        return (
          left + (column + 0.5) * step +
          side * slack * step * 1.25 * Math.sin((y / height) * 7 + column * 0.35 - time * 0.6 * side) +
          side * slack * step * 0.5 * Math.sin((y / height) * 13 - time * 0.9 + column)
        )
      }
      context.beginPath()
      const steps = 120
      for (let n = 0; n <= steps; n++) context.lineTo(centre((n / steps) * height) - wide / 2, (n / steps) * height)
      for (let n = steps; n >= 0; n--) context.lineTo(centre((n / steps) * height) + wide / 2, (n / steps) * height)
      context.fill()
    }
  }
})

// Pages: small layouts on one grid of four by six. Each block is column, row, width, height and kind:
// r and i are pictures in red and ink, h is a headline and x is text.
{
  const element = document.querySelector('.pages')
  const layouts = [
    '0042r 0221x 2221x 0510h',
    '0011h 0143i 0421x 2421x',
    '0046r 0010h',
    '0014x 1033r 1312x 2312x 3312x 1530h',
    '0020h 0122i 2122r 0322x 2322i',
    '0023x 2024r 0323i 2422x',
    '0040h 0114x 1114x 2114x 3114i 0540h',
    '0033r 3013x 0333x 3313i',
    '1022i 0312x 1312x 2312x 3312x',
    '0041h 0411x 1411x 2422r',
    '0026i 2011h 2222x 2521x',
    '0011r 1111i 2211r 3311i 0412x 2412x',
  ]
  const [margin, gap, wide, tall] = [12, 5, 30.25, 29.5]
  let count = 0
  for (const layout of element ? layouts : []) {
    const page = svg('svg', { viewBox: '0 0 160 226', class: 'page col-2 tablet-4 mobile-6' })
    page.append(svg('rect', { class: 'sheet-fill', width: 160, height: 226 }))
    for (const block of layout.split(' ')) {
      const [column, row, across, down] = [...block].map(Number)
      const kind = block[4]
      const x = margin + column * (wide + gap)
      const y = margin + row * (tall + gap)
      const width = across * (wide + gap) - gap
      const height = Math.max(1, down) * (tall + gap) - gap
      if (kind === 'x') {
        for (let line = 0; line * 6 + 2 <= height; line++) {
          const end = (line + 1) * 6 + 2 > height ? 0.6 : 1
          page.append(svg('rect', { class: 'type-line', x, y: y + line * 6, width: width * end, height: 2 }))
        }
      } else if (kind === 'h') {
        page.append(svg('rect', { class: 'ink-fill', x, y, width: Math.min(width, 100), height: 12 }))
      } else {
        const colour = kind === 'r' ? 'red' : 'ink-fill'
        page.append(svg('rect', { class: `${colour} picture`, style: `--i: ${count++}`, x, y, width, height }))
      }
    }
    element.append(page)
  }
}

// Strings: six square frames with strings from side to side. Places on a frame are numbered from 0 to 1,
// clockwise from its top left corner, and every curve is only where the straight lines meet.
{
  const place = (along) => {
    const turn = (((along % 1) + 1) % 1) * 4
    const side = Math.floor(turn)
    const far = turn - side
    return [[far, 0], [1, far], [1 - far, 1], [0, 1 - far]][side]
  }
  // Each place is tied to the one that much further on.
  const tie = (count, further) => Array.from({ length: count }, (_, n) => [place(n / count), place(n / count + further)])
  // One corner's strings, and the same in the other three.
  const quarters = (count, sway, string) =>
    Array.from({ length: count / 4 + 1 }, (_, n) => (4 * n) / count).flatMap((part) => {
      const [from, to] = string((1 - part) / 2, part ** (1 + sway * 0.14) / 2)
      return [[0, 0], [1, 0], [0, 1], [1, 1]].map((flip) => [from, to].map((end) => end.map((at, axis) => (flip[axis] ? 1 - at : at))))
    })
  const frames = [
    (count, sway) => {
      const bend = 1 + sway * 0.16
      return Array.from({ length: count / 2 }, (_, n) => (2 * n) / count).flatMap((far) => [
        [[0, far], [far ** bend, 1]],
        [[1, 1 - far], [1 - far ** bend, 0]],
      ])
    },
    // All four corners, half a side each, leave a circle.
    (count, sway) => quarters(count, sway, (near, far) => [[0, near], [far, 0]]),
    // The same strings, tied to the two middle lines instead of the sides, make a star.
    (count, sway) => quarters(count, sway, (near, far) => [[0.5, near], [far, 0.5]]),
    (count, sway) => {
      const lines = []
      let square = [[0, 0], [1, 0], [1, 1], [0, 1]]
      for (let n = 0; n < count / 3; n++) {
        const next = square.map((corner, k) => corner.map((from, axis) => from + (square[(k + 1) % 4][axis] - from) * (0.065 + sway * 0.012)))
        square.forEach((corner, k) => lines.push([corner, square[(k + 1) % 4]]))
        square = next
      }
      return lines
    },
    (count, sway) => tie(count * 1.5, 0.375 + sway * 0.022),
    // Every string from the upper side crosses the middle, so an hourglass appears.
    (count, sway) => Array.from({ length: count / 2 + 1 }, (_, n) => (2 * n) / count).map((far) => [[far, 0], [0.5 - (far - 0.5) * (0.8 + sway * 0.2), 1]]),
  ]
  canvas('.strings', (context, width, height, time) => {
    const across = width > height ? 3 : 2
    const down = 6 / across
    // The canvas is as tall as its squares need, so what is left over is the gutters.
    const gap = (across * height - down * width) / (across * (down - 1) - down * (across - 1))
    const side = (width - gap * (across - 1)) / across
    context.lineWidth = Math.max(0.5, side / 480)
    frames.forEach((strings, n) => {
      context.save()
      context.translate((n % across) * (side + gap) + context.lineWidth / 2, Math.floor(n / across) * (side + gap) + context.lineWidth / 2)
      const size = side - context.lineWidth
      context.strokeStyle = TEAL
      context.beginPath()
      context.rect(0, 0, size, size)
      for (const [from, to] of strings(side > 240 ? 120 : 80, Math.sin(time * 0.4 + n * 1.3))) {
        context.moveTo(from[0] * size, from[1] * size)
        context.lineTo(to[0] * size, to[1] * size)
      }
      context.stroke()
      context.restore()
    })
  })
}

// Half step: two discs cross a field of stripes, and black and white change places inside them.
canvas('.half-step', (context, width, height, time) => {
  const dots = context.canvas.width / width
  const count = Math.round(width / (width > 600 ? 10 : 5.4) / 2) * 2 + 1
  const edge = (n) => Math.round((n / count) * width * dots) / dots
  context.fillStyle = INK
  for (let n = 0; n < count; n += 2) context.fillRect(edge(n), 0, edge(n + 1) - edge(n), height)
  // Ink on ink leaves nothing, and ink on nothing leaves ink.
  context.globalCompositeOperation = 'xor'
  const radius = height * 0.36
  const reach = width / 2 - radius - height * 0.08
  for (const side of [-1, 1]) {
    context.beginPath()
    context.arc(width / 2 + side * reach * Math.cos(time * 0.24), height / 2 + side * height * 0.06 * Math.sin(time * 0.31), radius, 0, Math.PI * 2)
    context.fill()
  }
})

// Pleats: a sheet folded both ways, so that it opens and closes in one movement.
canvas('.pleats', (context, width, height, time) => {
  const columns = 24
  const rows = 6
  const lean = width * 0.016
  const wide = (width - lean * 2) / columns
  const deepest = wide * 0.85
  const tall = (height - deepest * 2) / rows
  const place = (column, row) => {
    const fold = deepest * (0.52 + 0.48 * Math.sin(time * 0.8 - column * 0.26))
    return [lean + column * wide + (row % 2 ? lean : -lean), deepest + row * tall + (column % 2 ? fold : -fold)]
  }
  const colours = [RED, PALE_RED, TEAL, PALE_TEAL]
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      context.beginPath()
      context.lineTo(...place(column, row))
      context.lineTo(...place(column + 1, row))
      context.lineTo(...place(column + 1, row + 1))
      context.lineTo(...place(column, row + 1))
      context.closePath()
      context.fillStyle = context.strokeStyle = colours[(row % 2) * 2 + (column % 2)]
      context.lineWidth = 0.6
      context.fill()
      context.stroke()
    }
  }
})

// Ridges: level lines drawn from back to front, each hiding what is behind it.
canvas('.ridges', (context, width, height, time) => {
  const count = 44
  const top = height * 0.11
  const gap = (height - top - 2) / (count - 1)
  context.lineWidth = Math.max(1, width / 700)
  context.strokeStyle = INK
  context.fillStyle = PAPER
  for (let n = 0; n < count; n++) {
    const y = top + n * gap
    const middle = width * (0.5 + 0.13 * Math.sin(n * 0.12 + time * 0.3))
    const tallest = height * 0.11 * (0.35 + 0.65 * Math.sin((n / count) * Math.PI))
    const line = new Path2D()
    for (let x = 0; x <= width + 4; x += 5) {
      const near = Math.exp(-(((x - middle) / (width * 0.19)) ** 2))
      const swell =
        0.5 +
        0.28 * Math.sin(x * (18 / width) + n * 0.5 + time * 0.7) +
        0.22 * Math.sin(x * (41 / width) - n * 0.8 + time * 0.5)
      line.lineTo(x, y - near * swell * tallest)
    }
    const land = new Path2D(line)
    land.lineTo(width + 4, y + gap * 3)
    land.lineTo(0, y + gap * 3)
    context.fill(land)
    context.stroke(line)
  }
})
