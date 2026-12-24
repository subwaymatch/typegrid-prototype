// The decorative plates. Each one looks for its own element and does nothing without it,
// so a plate can be taken off the page by deleting its section from index.html.

export const RED = '#ee4432'
export const TEAL = '#10decd'
export const PALE_RED = '#fbd0cb'
const PALE_TEAL = '#c3f6f2'
export const INK = '#111'
export const PAPER = '#fff'

const still = matchMedia('(prefers-reduced-motion: reduce)')

// The same fixed sequence of numbers from 0 to 1 on every visit.
export function sequence(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

export const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2)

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
  const characters = [...(element.dataset.characters ?? '')]
  for (let n = 0; n < +element.dataset.repeat; n++) {
    const part = document.createElement('i')
    part.style.setProperty('--n', n)
    if (characters[n]) part.dataset.letter = characters[n]
    element.append(part)
  }
}

// Calls back when the element comes near the screen, leaves it, or the motion setting changes.
function whileNear(element, change) {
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

// Halftone: two screens of dots at the angles a press would use, each following its own soft light.
canvas('.halftone', (context, width, height, time) => {
  const pitch = Math.max(8, width / 78)
  const reach = Math.hypot(width, height) / 2 + pitch
  const spread = width * 0.24
  context.globalCompositeOperation = 'multiply'

  const screen = (colour, angle, x, y) => {
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    context.beginPath()
    for (let u = -reach; u < reach; u += pitch) {
      for (let v = -reach; v < reach; v += pitch) {
        const px = width / 2 + u * cos - v * sin
        const py = height / 2 + u * sin + v * cos
        if (px < -pitch || py < -pitch || px > width + pitch || py > height + pitch) continue
        const distance = Math.hypot(px - x, py - y) / spread
        const radius = pitch * 0.74 * Math.exp(-distance * distance * 0.75)
        if (radius < 0.5) continue
        context.moveTo(px + radius, py)
        context.arc(px, py, radius, 0, Math.PI * 2)
      }
    }
    context.fillStyle = colour
    context.fill()
  }

  screen(RED, Math.PI / 12, width * (0.35 + 0.1 * Math.sin(time * 0.41)), height * (0.46 + 0.2 * Math.cos(time * 0.33)))
  screen(TEAL, (Math.PI * 5) / 12, width * (0.65 + 0.1 * Math.sin(time * 0.37 + 2)), height * (0.54 + 0.2 * Math.cos(time * 0.29 + 1)))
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
      face(PALE_TEAL, [[x, y - b - tall], [x + a, y - tall], [x, y + b - tall], [x - a, y - tall]])
    }
  }
})

// Layouts: nine blocks fill the twelve columns, and find a new arrangement every few seconds.
{
  const element = document.querySelector('.layouts')
  const columns = 12
  const rows = 6
  const random = sequence(29)

  // Cut the largest block in two until there are enough of them.
  const divide = (count) => {
    const boxes = [{ x: 0, y: 0, w: columns, h: rows }]
    while (boxes.length < count) {
      boxes.sort((a, b) => b.w * b.h - a.w * a.h)
      const box = boxes.splice(random() < 0.75 ? 0 : 1, 1)[0] ?? boxes.shift()
      const vertical = box.h < 2 || (box.w > 1 && box.w >= box.h * (0.7 + random() * 0.8))
      const side = vertical ? box.w : box.h
      const cut = Math.max(1, Math.min(side - 1, Math.round(side * (0.28 + random() * 0.44))))
      boxes.push(
        vertical ? { ...box, w: cut } : { ...box, h: cut },
        vertical ? { ...box, x: box.x + cut, w: box.w - cut } : { ...box, y: box.y + cut, h: box.h - cut },
      )
    }
    return boxes
  }

  const parts = [...(element?.children ?? [])]
  let current = []
  const arrange = () => {
    const boxes = divide(parts.length)
    // Each block goes to the nearest free place.
    current = parts.map((part, n) => {
      const from = current[n]
      if (from) boxes.sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))
      const box = boxes.shift()
      for (const key of 'xywh') part.style.setProperty(`--${key}`, box[key])
      return box
    })
  }

  if (element) {
    arrange()
    let timer = 0
    whileNear(element, (run) => {
      clearInterval(timer)
      element.classList.toggle('is-moving', run)
      if (run) timer = setInterval(arrange, 3200)
    })
  }
}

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

// Mesh: a flat grid of lines, pushed outward by a lens that wanders behind it.
canvas('.mesh', (context, width, height, time) => {
  const pitch = width > 700 ? width / 48 : width / 20
  const reach = Math.min(width * 0.3, height * 0.62)
  const lens = [width * (0.5 + 0.24 * Math.sin(time * 0.35)), height * (0.5 + 0.16 * Math.sin(time * 0.52 + 1))]
  const place = (x, y) => {
    const dx = x - lens[0]
    const dy = y - lens[1]
    const push = 1.15 * Math.exp((-(dx * dx + dy * dy) / (reach * reach)) * 3.2)
    context.lineTo(x + dx * push, y + dy * push)
  }
  context.strokeStyle = INK
  context.lineWidth = Math.max(1.5, pitch * 0.11)
  context.beginPath()
  for (let x = -pitch * 4 + ((width / 2) % pitch); x < width + pitch * 4; x += pitch) {
    context.moveTo(x, -80)
    for (let y = -60; y <= height + 60; y += 8) place(x, y)
  }
  for (let y = -pitch * 4 + ((height / 2) % pitch); y < height + pitch * 4; y += pitch) {
    context.moveTo(-80, y)
    for (let x = -60; x <= width + 60; x += 8) place(x, y)
  }
  context.stroke()
})

// Pages: small layouts on one grid of four by six. Each block is column, row, width, height and kind:
// r, t and i are pictures in red, teal and ink, h is a headline and x is text.
{
  const element = document.querySelector('.pages')
  const layouts = [
    '0042r 0221x 2221x 0510h',
    '0011h 0143i 0421x 2421x',
    '0046t 0010h',
    '0014x 1033r 1312x 2312x 3312x 1530h',
    '0020h 0122i 2122r 0322x 2322t',
    '0023x 2024t 0323r 2422x',
    '0040h 0114x 1114x 2114x 3114i 0540h',
    '0033r 3013x 0333x 3313t',
    '1022i 0312x 1312x 2312x 3312x',
    '0041h 0411x 1411x 2422r',
    '0026i 2011h 2222x 2521x',
    '0011t 1111r 2211i 3311t 0412x 2412x',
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
        const colour = { r: 'red', t: 'teal', i: 'ink-fill' }[kind]
        page.append(svg('rect', { class: `${colour} picture`, style: `--i: ${count++}`, x, y, width, height }))
      }
    }
    element.append(page)
  }
}

// Gravel: twenty-two columns of twelve squares, each turned and pushed further than the one before.
{
  const random = sequence(5)
  const stones = Array.from({ length: 22 * 12 }, () => [random() - 0.5, random() - 0.5, random() - 0.5, random() * 6.28])
  canvas('.gravel', (context, width, height, time) => {
    const side = width / 23.4
    const top = (height - side * 12) / 2
    context.lineWidth = Math.max(1, width / 800)
    stones.forEach(([turn, x, y, phase], n) => {
      const column = Math.floor(n / 12)
      const loose = (column / 21) ** 1.6 * (1 + 0.35 * Math.sin(time * 0.7 + phase))
      context.save()
      context.translate(
        (column + 0.5 + x * loose * 1.1) * side + context.lineWidth,
        top + ((n % 12) + 0.5 + y * loose * 1.1) * side,
      )
      context.rotate(turn * loose * 1.9 + loose * 0.12 * Math.sin(time * 0.5 + phase))
      context.strokeStyle = n === 197 ? RED : INK
      if (n === 197) {
        context.fillStyle = RED
        context.fillRect(-side / 2, -side / 2, side, side)
      }
      context.strokeRect(-side / 2, -side / 2, side, side)
      context.restore()
    })
  })
}

// Paths: a tile with four lines around each of two corners. A quarter turn always joins up again.
{
  const random = sequence(23)
  const tiles = Array.from({ length: 72 }, () => [Math.floor(random() * 2), 7 + random() * 9, random()])
  canvas('.paths', (context, width, height, time) => {
    const side = width / 12
    context.lineWidth = side * 0.085
    tiles.forEach(([start, period, phase], n) => {
      const cycle = time / period + phase
      const move = ease(Math.max(0, ((cycle % 1) - 0.84) / 0.16))
      context.save()
      context.translate(((n % 12) + 0.5) * side, (Math.floor(n / 12) + 0.5) * side)
      context.rotate(((start + Math.floor(cycle) + move) * Math.PI) / 2)
      for (const corner of [-1, 1]) {
        const from = corner < 0 ? 0 : Math.PI
        ;[0.29, 0.43, 0.57, 0.71].forEach((radius, line) => {
          context.beginPath()
          // A hair longer than a quarter, so that no gap shows where two tiles meet.
          context.arc((corner * side) / 2, (corner * side) / 2, radius * side, from - 0.012, from + Math.PI / 2 + 0.012)
          context.strokeStyle = line % 3 ? RED : INK
          context.stroke()
        })
      }
      context.restore()
    })
  })
}

// Combinations: four directions of line give fifteen different mixtures.
{
  const element = document.querySelector('.combinations')
  const directions = ['upright', 'level', 'rising', 'falling']
  const mixtures = Array.from({ length: 15 }, (_, n) => directions.filter((_, bit) => (n + 1) & (1 << bit)))
  mixtures.sort((a, b) => a.length - b.length)
  for (const mixture of element ? mixtures : []) {
    const cell = document.createElement('div')
    cell.className = 'combination col-3 tablet-3 mobile-4'
    cell.setAttribute('aria-hidden', 'true')
    for (const direction of mixture) {
      const layer = document.createElement('i')
      layer.className = direction
      cell.append(layer)
    }
    element.append(cell)
  }
}

// Morph: a wave passes through, and each circle grows into a square and back.
canvas('.morph', (context, width, height, time) => {
  const { step, left } = pageColumns(context, width)
  const first = -Math.ceil(left / step)
  const rows = Math.ceil(height / step) + 1
  const top = (height - rows * step) / 2
  context.fillStyle = RED
  context.beginPath()
  for (let row = 0; row < rows; row++) {
    for (let column = first; column < 12 - first; column++) {
      const x = left + (column + 0.5) * step
      const y = top + (row + 0.5) * step
      const wave = 0.5 + 0.5 * Math.sin(Math.hypot(column - 3, (row - rows / 2) * 1.3) * 0.62 - time * 0.9)
      const side = step * (0.2 + 0.72 * wave)
      context.roundRect(x - side / 2, y - side / 2, side, side, (side / 2) * (1 - wave ** 2))
    }
  }
  context.fill()
})

// Strings: points on a circle joined to their multiples, two to seven times. The curves draw themselves.
canvas('.strings', (context, width, height, time) => {
  const gap = (width * 40) / 1160
  const radius = (width - gap * 2) / 6
  const count = 180
  context.lineWidth = Math.max(0.5, width / 1500)
  for (let n = 0; n < 6; n++) {
    const x = radius + (n % 3) * (radius * 2 + gap)
    const y = radius + Math.floor(n / 3) * (radius * 2 + gap)
    const times = n + 2 + 0.22 * Math.sin(time * 0.35 + n * 1.3)
    context.strokeStyle = [RED, INK, TEAL, INK, TEAL, RED][n]
    context.beginPath()
    for (let point = 0; point < count; point++) {
      const from = (point / count) * Math.PI * 2 - Math.PI / 2
      const to = ((point * times) / count) * Math.PI * 2 - Math.PI / 2
      context.moveTo(x + Math.cos(from) * radius * 0.998, y + Math.sin(from) * radius * 0.998)
      context.lineTo(x + Math.cos(to) * radius * 0.998, y + Math.sin(to) * radius * 0.998)
    }
    context.stroke()
  }
})

// Phases: a lit disc in every column, a twelfth of a cycle further on than its neighbour.
canvas('.phases', (context, width, height, time) => {
  const { step, left } = pageColumns(context, width)
  const first = -Math.ceil(left / step)
  const rows = Math.max(1, Math.floor(height / step - 0.5))
  const top = (height - rows * step) / 2
  const radius = step * 0.36
  for (let row = 0; row < rows; row++) {
    for (let column = first; column < 12 - first; column++) {
      const phase = ((((column + row * 1.5) / 12 - time * 0.045) % 1) + 1) % 1
      const edge = Math.cos(phase * Math.PI * 2)
      context.save()
      context.translate(left + (column + 0.5) * step, top + (row + 0.5) * step)
      context.fillStyle = '#262626'
      context.beginPath()
      context.arc(0, 0, radius, 0, Math.PI * 2)
      context.fill()
      if (phase > 0.5) context.scale(-1, 1)
      context.fillStyle = (row + 1) % 3 ? PAPER : RED
      context.beginPath()
      context.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2)
      context.ellipse(0, 0, radius * Math.abs(edge), radius, 0, Math.PI / 2, -Math.PI / 2, edge > 0)
      context.fill()
      context.restore()
    }
  }
})

// Orbit: the name repeated around twelve circles, as many times as each has room for.
{
  const element = document.querySelector('.orbit')
  for (let n = 0; element && n < 12; n++) {
    const radius = 58 + n * 33
    const around = 2 * Math.PI * radius
    const group = svg('g', { style: `--n: ${n}` })
    const path = svg('path', {
      id: `orbit-${n}`,
      fill: 'none',
      d: `M580 ${450 - radius}a${radius} ${radius} 0 1 1 -0.01 0`,
    })
    const text = svg('text')
    const words = svg('textPath', { href: `#orbit-${n}`, textLength: around.toFixed(1), lengthAdjust: 'spacing' })
    words.textContent = 'Typegrid \u00a0'.repeat(Math.max(1, Math.round(around / 84)))
    text.append(words)
    group.append(path, text)
    element.append(group)
  }
}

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
  const top = height * 0.24
  const gap = (height - top - 2) / (count - 1)
  context.lineWidth = Math.max(1, width / 700)
  context.fillStyle = PAPER
  for (let n = 0; n < count; n++) {
    const y = top + n * gap
    const middle = width * (0.5 + 0.13 * Math.sin(n * 0.12 + time * 0.3))
    const tallest = height * 0.24 * (0.35 + 0.65 * Math.sin((n / count) * Math.PI))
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
    context.strokeStyle = n % 11 === 5 ? RED : INK
    context.stroke(line)
  }
})

// Tunnel: twenty-four sectors of checkers whose rings grow by a constant ratio, so moving in never ends.
canvas('.tunnel', (context, width, height, time) => {
  const sectors = 24
  const ratio = 1.3
  const reach = Math.hypot(width, height) / 2
  const zoom = 2 * ((time * 0.07) % 1)
  const smallest = width / 90
  const angle = (Math.PI * 2) / sectors
  context.translate(width / 2, height / 2)
  context.rotate(time * 0.03)
  context.fillStyle = RED
  context.beginPath()
  for (let ring = 0; smallest * ratio ** (ring + zoom - 2) < reach; ring++) {
    const inner = smallest * ratio ** (ring + zoom - 2)
    const outer = inner * ratio
    for (let sector = ring % 2; sector < sectors; sector += 2) {
      context.moveTo(Math.cos(sector * angle) * inner, Math.sin(sector * angle) * inner)
      context.arc(0, 0, outer, sector * angle, (sector + 1) * angle)
      context.arc(0, 0, inner, (sector + 1) * angle, sector * angle, true)
      context.closePath()
    }
  }
  context.fill()
})
