// The Swiss plates, made out of what is in the photographs. Like the others, each one looks
// for its own element, and can be taken off the page by deleting its section from index.html.

import { canvas, whileNear, INK, RED } from './art.js'

// Calls back every so many seconds while an element is near the screen. The callback says how long to wait.
function whileSeen(element, step) {
  let timer = 0
  whileNear(element, (run) => {
    clearTimeout(timer)
    const next = () => (timer = setTimeout(next, step() * 1000))
    if (run) timer = setTimeout(next, 1200)
  })
}

// Through: the photograph is only fetched once the reader is a screen away from it.
{
  const element = document.querySelector('.through')
  if (element) {
    const early = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        element.classList.add('has-picture')
        early.disconnect()
      },
      { rootMargin: '100%' },
    )
    early.observe(element)
  }
}

// Arrows: every sign points along the rows and columns to the red one, wherever it moves.
{
  const element = document.querySelector('.arrows')
  const signs = Array.from({ length: element ? 72 : 0 }, () => {
    const sign = document.createElement('i')
    sign.angle = 0
    element.append(sign)
    return sign
  })
  const places = [[0.7, 0.35], [0.2, 0.7], [0.45, 0.1], [0.9, 0.9], [0.05, 0.2], [0.55, 0.6], [0.95, 0.1], [0.3, 0.45]]
  let at = 0
  let goal = -1
  let across = 0

  const point = (index) => {
    if (index === goal) return
    goal = index
    signs.forEach((sign, n) => {
      const x = (goal % across) - (n % across)
      const y = Math.floor(goal / across) - Math.floor(n / across)
      sign.classList.toggle('is-goal', n === goal)
      sign.style.setProperty('--when', `${Math.hypot(x, y) * 55}ms`)
      if (n === goal) return
      const wanted = Math.abs(x) >= Math.abs(y) ? (x > 0 ? 0 : 180) : y > 0 ? 90 : 270
      // The short way round, so that no sign ever turns more than half a circle.
      sign.angle += ((((wanted - sign.angle + 180) % 360) + 360) % 360) - 180
      sign.style.setProperty('--turn', `${sign.angle}deg`)
    })
  }
  const move = () => {
    const rows = signs.length / across
    const [x, y] = places[at % places.length]
    point(Math.floor(y * rows) * across + Math.floor(x * across))
  }

  if (element) {
    new ResizeObserver(() => {
      const now = getComputedStyle(element).gridTemplateColumns.split(' ').length
      if (now === across) return
      across = now
      goal = -1
      move()
    }).observe(element)
    let held = false
    element.addEventListener('pointerover', ({ target }) => {
      const index = signs.indexOf(target)
      if (index < 0) return
      held = true
      point(index)
    })
    element.addEventListener('pointerleave', () => (held = false))
    whileSeen(element, () => {
      if (!held) {
        at++
        move()
      }
      return 3.4
    })
  }
}

// Timetable: a day is as wide as the page's twelve columns, two hours to each. The trains between two cities
// leave at the same minutes of every hour, so they draw a lattice. One of them is the 10:02.
const hours = document.querySelectorAll('.timetable__hours span')
canvas('.timetable canvas', (context, width, height, time) => {
  const hour = (hours[11].offsetLeft - hours[0].offsetLeft) / 22
  const line = Math.max(1, Math.min(2, width / 580))
  const edge = line * 2
  const run = (from, down, colour, wide) => {
    const [x, y] = [from * hour, down ? edge : height - edge]
    const [dx, dy] = [(58 / 60) * hour, (height - edge * 2) * (down ? 1 : -1)]
    context.strokeStyle = colour
    context.lineWidth = wide
    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + dx, y + dy)
    context.stroke()
    // The train itself, on its way along the line.
    const front = ((time * 0.07 + from * 0.618) % 1) * 1.16
    const [a, b] = [Math.max(0, front - 0.16), Math.min(1, front)]
    if (a >= b) return
    context.lineWidth = wide * (width > 700 ? 3.4 : 2.6)
    context.beginPath()
    context.moveTo(x + dx * a, y + dy * a)
    context.lineTo(x + dx * b, y + dy * b)
    context.stroke()
  }
  for (let from = 5; from < 22; from++) {
    run(from, false, INK, line)
    if (from !== 10) run(from + 2 / 60, true, INK, line)
  }
  run(10 + 2 / 60, true, RED, line * 2)
})

// Cantons: one square each, set down in the order in which they joined. The newest is red.
{
  const element = document.querySelector('.cantons')
  const map = document.querySelector('.cantons__map')
  const year = document.querySelector('.cantons__year')
  const names = document.querySelector('.cantons__names')
  const joined = [
    [1291, 'Uri, Schwyz, Obwalden and Nidwalden', 'UR SZ OW NW'],
    [1332, 'Lucerne', 'LU'],
    [1351, 'Zürich', 'ZH'],
    [1352, 'Glarus and Zug', 'GL ZG'],
    [1353, 'Bern', 'BE'],
    [1481, 'Fribourg and Solothurn', 'FR SO'],
    [1501, 'Basel and Schaffhausen', 'BS BL SH'],
    [1513, 'Appenzell', 'AR AI'],
    [1803, 'St. Gallen, Graubünden, Aargau, Thurgau, Ticino and Vaud', 'SG GR AG TG TI VD'],
    [1815, 'Valais, Neuchâtel and Geneva', 'VS NE GE'],
    [1979, 'Jura', 'JU'],
  ]
  const places = ['..BS.SH...', '.JUBLAGZHTGAR.', '.NESOLUZGSZSGAI', 'VDFRBEOWNWGL..', 'GE.VS.URGR..', '....TI...']
  const squares = {}
  places.forEach((row, y) => {
    let x = 0
    for (const code of row.match(/\.|[A-Z]{2}/g)) {
      x++
      if (code === '.') continue
      const square = document.createElement('i')
      square.textContent = code
      square.style.gridArea = `${y + 1} / ${x}`
      squares[code] = square
      map?.append(square)
    }
  })
  let at = joined.length - 1
  const show = () => {
    joined.forEach(([, , codes], n) => {
      for (const code of codes.split(' ')) {
        squares[code].classList.toggle('is-in', n <= at)
        squares[code].classList.toggle('is-new', n === at)
      }
    })
    year.textContent = joined[at][0]
    names.textContent = joined[at][1]
  }
  if (element) {
    show()
    whileSeen(element, () => {
      at = (at + 1) % joined.length
      show()
      return at === joined.length - 1 ? 5 : 1.9
    })
  }
}

// Lights: a façade at night. Now and then the lit windows happen to spell one of the two cities. The two
// red windows are always lit, and turn out to be the dots of the Ü. The windows are squares, thirty-five from one
// side of the page's columns to the other, and both names begin where the text above them does.
{
  const letters = {
    B: '####.#...##...#####.#...##...#####.',
    A: '.###.#...##...#######...##...##...#',
    S: '.#####....#.....###.....#....#####.',
    E: '######....#....####.#....#....#####',
    L: '#....#....#....#....#....#....#####',
    Z: '#####....#...#...#...#...#....#####',
    U: '#...##...##...##...##...##...#.###.',
    R: '####.#...##...#####.#.#..#..#.#...#',
    I: '###.#..#..#..#..#.###',
    C: '.#####....#....#....#....#.....####',
    H: '#...##...##...#######...##...##...#',
  }
  const count = 35
  const size = 0.62
  const chance = (n) => {
    const value = Math.sin(n * 127.1 + 11.7) * 43758.5453
    return value - Math.floor(value)
  }
  const spell = (word) => {
    const lit = new Set()
    let x = 0
    for (const letter of word) {
      const wide = letters[letter].length / 7
      ;[...letters[letter]].forEach((part, n) => part === '#' && lit.add(`${x + (n % wide)} ${Math.floor(n / wide)}`))
      x += wide + 1
    }
    return (column, row) => (lit.has(`${column} ${row}`) ? 1 : 0)
  }
  const anyone = (seed) => (column, row) => {
    const luck = chance(row * 97 + column + seed * 5000)
    return luck < 0.24 ? [0.3, 0.55, 1][Math.floor(luck * 12.5)] : 0
  }
  const evenings = [spell('BASEL'), anyone(1), spell('ZURICH'), anyone(2)]
  // The U of ZÜRICH is the second letter, and its dots are two rows above it.
  const always = (column, row) => row === -2 && (column === 7 || column === 9)
  const lasts = 7
  let measured = 0
  let left = 0
  let pitch = 0

  canvas('.lights', (context, width, height, time) => {
    if (width !== measured) {
      const text = document.querySelector('#lights .row')
      const { paddingLeft } = getComputedStyle(text)
      measured = width
      left = text.getBoundingClientRect().left - context.canvas.getBoundingClientRect().left + parseFloat(paddingLeft)
      pitch = (text.clientWidth - 2 * parseFloat(paddingLeft)) / (count - 1 + size)
    }
    context.fillStyle = INK
    context.fillRect(0, 0, width, height)
    const rows = Math.round(height / pitch - 1 + size)
    // The names are nine rows tall, dots and all.
    const first = Math.floor((rows - 9) / 2) + 2
    const evening = Math.floor(time / lasts)
    const now = evenings[evening % evenings.length]
    const before = evenings[(evening + evenings.length - 1) % evenings.length]
    for (let line = 0; line < rows; line++) {
      const row = line - first
      const y = (line + 1 - size) * pitch
      for (let column = -Math.ceil(left / pitch); left + column * pitch < width; column++) {
        // Everybody finds the switch at their own moment, within the first three seconds.
        const part = Math.min(1, Math.max(0, ((time % lasts) - chance(line * 53 + column + 0.5) * 3) / 0.35))
        const light = before(column, row) + (now(column, row) - before(column, row)) * part
        const tone = Math.round(42 + light * 213)
        context.fillStyle = always(column, row) ? RED : `rgb(${tone} ${tone} ${tone})`
        context.fillRect(left + column * pitch, y, pitch * size, pitch * size)
      }
    }
  })
}

// Crosses: arms of every proportion. The red one is the flag's, and it does not move.
{
  const element = document.querySelector('.crosses')
  const shapes = [[1, 20], [10, 30], [3, 12], [12, 24], [4, 32], [8, 14], [2, 9], [6, 20], [10, 18], [1, 32], [15, 32], [3, 26]]
  shapes.forEach(([thick, long], n) => {
    const flag = thick === 6
    const bar = (wide, tall, name) =>
      `<rect class="${name}" x="${16 - wide / 2}" y="${16 - tall / 2}" width="${wide}" height="${tall}" />`
    element?.insertAdjacentHTML(
      'beforeend',
      `<svg class="cross col-2 tablet-2 mobile-4 ${flag ? 'cross--flag' : ''}" style="--i: ${n}" viewBox="0 0 32 32">
        <rect class="ground" width="32" height="32" />${bar(thick, long, 'upright')}${bar(long, thick, 'level')}</svg>`,
    )
  })
}
