// The Swiss plates, made out of what is in the photographs. Like the others, each one looks
// for its own element, and can be taken off the page by deleting its section from index.html.

import { canvas, whileNear, INK, RED } from './art.js'
import ic2000Cab from './assets/trains/ic2000-cab.webp'
import ic2000Coach from './assets/trains/ic2000-coach.webp'
import icnEnd from './assets/trains/icn-end.webp'
import icnMiddle from './assets/trains/icn-middle.webp'
import re460 from './assets/trains/re460.webp'
import twindexxEnd from './assets/trains/twindexx-end.webp'
import twindexxMiddle from './assets/trains/twindexx-middle.webp'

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

// Timetable: the trains between two cities leave at the same minutes of every hour, so their lines make a
// lattice from the first hour to the last. One of them is the 10:02. A run of 58 minutes is drawn as an hour.
{
  // Each car is a picture that points to the right, 112 wide, with an edge of paper of 6 around it.
  const [WIDE, EDGE] = [112, 6]
  // Three trains of the Swiss railroads: the Twindexx, which runs as the IC 3 from Basel to Zürich like the 10:02,
  // a Re 460 with double-deck coaches, and the tilting ICN. The last car comes first, and points backward.
  const trains = [
    [twindexxEnd, twindexxMiddle, twindexxEnd],
    [ic2000Cab, ic2000Coach, re460],
    [icnEnd, icnMiddle, icnEnd],
  ]
  const load = async (source) => {
    const image = new Image()
    image.src = source
    await image.decode()
    return image
  }

  const paint = (trains) => (context, width, height, time) => {
    const row = context.canvas.parentElement.querySelector('.timetable__hours')
    const stops = [...row.children].filter((stop) => stop.offsetParent).map((stop) => +stop.textContent)
    const [first, last] = [stops[0], stops.at(-1)]
    const hour = row.offsetWidth / (last - first)
    const wide = Math.min(44, hour * 0.48)
    const thin = width > 700 ? 2 : 1.5

    // Along the line from Basel at the top to Zürich at the bottom, or the other way.
    const follow = (from, up, draw) => {
      context.save()
      context.translate(row.offsetLeft + (from - first) * hour, up ? height : 0)
      context.rotate(Math.atan2(up ? -height : height, hour))
      draw(Math.hypot(hour, height))
      context.restore()
    }
    const line = (from, up, color, thick) =>
      follow(from, up, (long) => {
        context.fillStyle = color
        context.fillRect(-thick, -thick / 2, long + thick * 2, thick)
      })
    const drive = (from, up, train, part) =>
      follow(from, up, (long) => {
        const size = wide / WIDE
        const gap = wide * 0.08
        const cars = train.map((image) => (image.width - EDGE * 2) * size)
        const whole = cars.reduce((sum, car) => sum + car + gap, -gap)
        let x = part * (long + whole + wide * 2) - whole - wide
        cars.forEach((car, n) => {
          const image = train[n]
          context.save()
          context.translate(x + car / 2, 0)
          context.scale(n ? size : -size, size)
          context.drawImage(image, -image.width / 2, -image.height / 2)
          context.restore()
          // The passage to the car behind it.
          if (n) {
            context.fillStyle = '#3a3d3f'
            context.fillRect(x - gap, -wide * 0.3, gap, wide * 0.6)
          }
          x += car + gap
        })
      })

    const departures = Array.from({ length: last - first }, (_, n) => first + n)
    for (const from of departures) {
      line(from, true, INK, thin)
      if (from !== 10) line(from, false, INK, thin)
    }
    line(10, false, RED, thin * 2)
    // The two lines of an hour cross halfway, so a train sets out on one when the train on the other is gone. From
    // one hour to the next, the start moves by so much that the trains never touch where two lines meet.
    for (const from of departures) {
      const turn = (time * 0.035 + from * 0.691) % 1
      drive(from, turn >= 0.5, trains[(from + 2) % 3], (turn * 2) % 1)
    }
  }

  Promise.all(trains.map((cars) => Promise.all(cars.map(load)))).then((loaded) =>
    canvas('.timetable canvas', paint(loaded)),
  )
}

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
