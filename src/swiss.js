// The Swiss plates, made out of what is in the photographs. Like the others, each one looks
// for its own element, and can be taken off the page by deleting its section from index.html.

import { canvas, whileNear, INK, PAPER, RED } from './art.js'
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

// Timetable: an hour is one column of the page, and a railroad track is a little narrower. The trains between two
// cities leave at the same minutes of every hour, so their tracks make a lattice. One of them is the 10:02.
// A run of 58 minutes is drawn as a whole hour, so that every track starts and ends on a column.
{
  const hours = [...document.querySelectorAll('.timetable__hours span')]
  // The places on a track are this far apart.
  const FINE = 4
  const TIES = 0.8
  let shape = null

  // The line in the middle of a track, as places that are equally far apart: x, y and the direction.
  const lay = (across, down, gap) => {
    const at = (part) => [across * part * part * (3 - 2 * part), down * part]
    const places = []
    let far = 0
    let [x, y] = at(0)
    for (let n = 1; n <= 800; n++) {
      const [nextX, nextY] = at(n / 800)
      const step = Math.hypot(nextX - x, nextY - y)
      far += step
      if (far >= gap || !places.length) {
        places.push([x, y, (nextX - x) / step, (nextY - y) / step])
        far = 0
      }
      ;[x, y] = [nextX, nextY]
    }
    places.push([across, down, 0, 1])
    return places
  }

  // A track is drawn once, and after that only copied, which is much less work.
  const picture = (width, height, scale, draw) => {
    const element = document.createElement('canvas')
    element.width = Math.ceil(width * scale)
    element.height = Math.ceil(height * scale)
    const context = element.getContext('2d')
    context.scale(scale, scale)
    draw(context)
    return { element, width: element.width / scale, height: element.height / scale }
  }

  const drawTrack = (context, color, { wide, ties, places }) => {
    const along = (side) => {
      context.beginPath()
      for (const [x, y, dx, dy] of places) context.lineTo(x - dy * side, y + dx * side)
      context.stroke()
    }
    context.translate(wide, 0)
    // Paper around the track, so that it crosses over the one below it.
    context.strokeStyle = PAPER
    context.lineWidth = wide * (TIES + 0.24)
    along(0)
    context.strokeStyle = color
    context.lineWidth = wide * 0.13
    context.beginPath()
    const pitch = Math.max(2, Math.round((wide * 0.34) / FINE))
    for (let n = Math.round(pitch / 2); n < places.length; n += pitch) {
      const [x, y, dx, dy] = places[n]
      context.moveTo(x - (dy * ties) / 2, y + (dx * ties) / 2)
      context.lineTo(x + (dy * ties) / 2, y - (dx * ties) / 2)
    }
    context.stroke()
    context.lineWidth = wide * 0.075
    along(wide * 0.27)
    along(wide * -0.27)
  }

  const prepare = (width, height, scale) => {
    const stops = hours.filter((stop) => stop.offsetParent).map((stop) => [+stop.textContent, stop.offsetLeft])
    const hour = stops[1][1] - stops[0][1]
    // The ties are 0.8 of what everything else is measured in.
    const ties = hours[1].getBoundingClientRect().width
    const wide = ties / TIES
    const plan = { width, height, scale, stops, wide, ties, places: lay(hour, height, FINE) }
    plan.tracks = [INK, RED].map((color) =>
      picture(hour + wide * 2, height, scale, (context) => drawTrack(context, color, plan)),
    )
    return plan
  }

  // Each car is a picture that points to the right, 112 wide, with an edge of paper of 6 around it.
  const WIDE = 112
  const EDGE = 6
  const load = async (source) => {
    const image = new Image()
    image.src = source
    await image.decode()
    return image
  }

  const paint = (trains) => (context, width, height, time) => {
    const scale = context.getTransform().a
    if (shape?.width !== width || shape.height !== height || shape.scale !== scale) {
      shape = prepare(width, height, scale)
    }
    const { stops, wide, ties, places, tracks } = shape

    // Where a train is on the track, and a little before and after it.
    const place = (far) => {
      const n = Math.round(far / FINE)
      if (n < 0) return [0, far]
      if (n >= places.length) return [places.at(-1)[0], height + far - (places.length - 1) * FINE]
      return places[n]
    }

    const run = (x, up, red, train, front) => {
      context.save()
      context.translate(x + ties / 2, up ? height : 0)
      if (up) context.scale(1, -1)
      const track = tracks[+red]
      context.drawImage(track.element, -wide, 0, track.width, track.height)
      // The train: three cars from the last to the first. Each one is straight, and turned by its two bogies.
      const size = (wide * 0.58) / WIDE
      const gap = wide * 0.05
      const cars = train.map((image) => ({ image, long: (image.width - EDGE * 2) * size }))
      const whole = cars.reduce((sum, { long }) => sum + long + gap, 0)
      let far = front * (height * 1.03 + whole) - whole
      let end = null
      cars.forEach(({ image, long }, n) => {
        const back = place(far + long * 0.18)
        const ahead = place(far + long * 0.82)
        const [x, y] = [(back[0] + ahead[0]) / 2, (back[1] + ahead[1]) / 2]
        const way = Math.atan2(ahead[1] - back[1], ahead[0] - back[0])
        const [dx, dy] = [(Math.cos(way) * long) / 2, (Math.sin(way) * long) / 2]
        context.save()
        context.translate(x, y)
        context.rotate(way)
        context.scale(size, size)
        // The last car is the first one the other way round.
        if (n === 0) context.scale(-1, 1)
        context.drawImage(image, -image.width / 2, -image.height / 2)
        context.restore()
        // The passage between this car and the one behind it.
        if (end) {
          context.strokeStyle = '#3a3d3f'
          context.lineWidth = wide * 0.36
          context.beginPath()
          context.moveTo(...end)
          context.lineTo(x - dx, y - dy)
          context.stroke()
        }
        end = [x + dx, y + dy]
        far += long + gap
      })
      context.restore()
    }

    // Every track goes over one neighbor and under the other, and the red one over both.
    const runs = stops.slice(0, -1).flatMap(([from, x]) => [[from, x, false], [from, x, true]])
    const isRed = ([from, , up]) => from === 10 && !up
    const isOver = ([from, , up]) => isRed([from, 0, up]) || (from % 2 === 0) !== up
    for (const one of runs.sort((a, b) => isOver(a) - isOver(b) || isRed(a) - isRed(b))) {
      const [from, x, up] = one
      const train = trains[isRed(one) ? 0 : (from + up) % 3]
      run(x, up, isRed(one), train, ((time * 0.045 + from * 0.618 + up * 0.37) % 1) * 1.35)
    }
  }

  // Three trains of the Swiss railroads: the Twindexx, which runs as the IC 3 from Basel to Zürich like the 10:02,
  // a Re 460 with double-deck coaches, and the tilting ICN.
  const trains = [
    [twindexxEnd, twindexxMiddle, twindexxEnd],
    [ic2000Cab, ic2000Coach, re460],
    [icnEnd, icnMiddle, icnEnd],
  ]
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
