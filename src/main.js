import '@fontsource-variable/inter'
import '@fontsource-variable/archivo/wdth.css'
import './styles/site.css'
import './styles/art.css'
import './styles/type.css'
import './styles/paper.css'
import './styles/swiss.css'
import './styles/mark.css'
import './art.js'
import './type.js'
import './story.js'
import './swiss.js'
import './mark.js'

// The page's own twelve columns, laid over everything on it.
const overlay = document.createElement('div')
overlay.className = 'overlay'
overlay.setAttribute('aria-hidden', 'true')
overlay.innerHTML = `<div class="container"><div class="row">${'<i class="col-1 tablet-1 mobile-1"></i>'.repeat(12)}</div></div>`
document.body.append(overlay)

const button = document.querySelector('[data-action="grid"]')

function toggleGrid() {
  const on = overlay.classList.toggle('is-on')
  button.textContent = on ? 'Hide the grid' : 'Show the grid'
}

button.addEventListener('click', toggleGrid)
document.addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() === 'g' && !event.metaKey && !event.ctrlKey && !event.altKey) toggleGrid()
})

// The mosaic: one quarter circle per module, in a fixed but irregular order.
const tiles = document.querySelector('.tiles')
const colors = ['--red', '--teal', '--red', '--ink', '--teal', '--pale-red', '--pale-teal']
let seed = 7
const next = (n) => (seed = (seed * 16807) % 2147483647) % n

for (let i = 0; i < 72; i++) {
  const tile = document.createElement('i')
  tile.style.setProperty('--c', `var(${colors[next(colors.length)]})`)
  tile.style.setProperty('--turn', `${next(4) * 90}deg`)
  tile.style.setProperty('--when', `${-next(32000)}ms`)
  tiles.append(tile)
}

// Let the drawings move only while they are on or near the screen.
const near = new IntersectionObserver(
  (entries) => entries.forEach((entry) => entry.target.classList.toggle('is-near', entry.isIntersecting)),
  { rootMargin: '20%' },
)
document.querySelectorAll('[data-art]').forEach((art) => near.observe(art))
