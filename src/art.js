// The decorative plates. Each one looks for its own element and does nothing without it,
// so a plate can be taken off the page by deleting its section from index.html.

const RED = '#ee4432'
const TEAL = '#10decd'
const PALE_TEAL = '#c3f6f2'
const INK = '#111'
const PAPER = '#fff'

const still = matchMedia('(prefers-reduced-motion: reduce)')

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
function canvas(selector, paint, time = 4) {
  const element = document.querySelector(selector)
  if (!element) return
  const context = element.getContext('2d')
  let width = 0
  let height = 0
  let last = 0
  let frame = 0

  const render = () => {
    const scale = element.width / width
    context.setTransform(scale, 0, 0, scale, 0, 0)
    context.globalCompositeOperation = 'source-over'
    context.clearRect(0, 0, width, height)
    paint(context, width, height, time)
  }

  const tick = (now) => {
    time += Math.min(now - last, 50) / 1000
    last = now
    render()
    frame = requestAnimationFrame(tick)
  }

  new ResizeObserver(([entry]) => {
    width = entry.contentRect.width
    height = entry.contentRect.height
    if (!width || !height) return
    const density = Math.min(devicePixelRatio, 2)
    element.width = Math.round(width * density)
    element.height = Math.round(height * density)
    render()
  }).observe(element)

  whileNear(element, (run) => {
    cancelAnimationFrame(frame)
    if (!run) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  })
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
  const element = document.querySelector('.needles')
  let pointer = null
  let target = null
  element?.addEventListener('pointermove', (event) => {
    const box = element.getBoundingClientRect()
    pointer = [event.clientX - box.left, event.clientY - box.top]
  })
  element?.addEventListener('pointerleave', () => (pointer = null))

  canvas('.needles', (context, width, height, time) => {
    const goal = pointer ?? [
      width * (0.5 + 0.34 * Math.sin(time * 0.43)),
      height * (0.5 + 0.34 * Math.sin(time * 0.71 + 1)),
    ]
    target = target ? target.map((value, axis) => value + (goal[axis] - value) * 0.06) : goal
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
  let seed = 29
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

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
