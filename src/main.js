import '@fontsource-variable/inter'
import './styles/site.css'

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
