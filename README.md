# Typegrid

A portfolio page for Typegrid, a 12-column grid system released in 2013 and featured on
[Best of Behance](https://www.behance.net/gallery/9386529/Typegrid) on September 13, 2013.

## The page

It has one idea. The hero is the 2013 poster, twelve translucent bars over large type, and on
desktop those bars are the page's real columns. Everything after it divides the same twelve again:

- **Six:** the poster's bar at twice the width, stepping down the page.
- **Four:** the default grid in red with a second grid in teal over it, one of its four numbers
  changed. Where they overlap, the two multiply.
- **Three, two and one:** the 2013 site on three phones, two tablets and a laptop.
- **The mark**, eight columns wide.

A few rules hold it together: two type sizes (the poster and the text), one typeface, one text
colour, red and teal only for the grid and the mark, and every element starting on a column line.
"Show the grid" in the masthead, or the `G` key, lays the twelve columns over the page.

## How it is built

- [Vite](https://vite.dev) with plain HTML and CSS, and a few lines of JavaScript for the grid overlay.
- `public/typegrid.css` is the grid itself: CSS Grid driven by four custom properties. The page
  links this exact file and offers it as a download.
- Every bar is a CSS gradient. The bars part as they scroll in (CSS scroll-driven animation)
  and then keep drifting very slowly, using only transforms. With reduced motion, everything is still.
- Inter (variable), self-hosted through Fontsource, in weights 400 and 600.
- The photographs in `src/assets/` are the original 2013 Behance images, cropped and graded to
  black and white with only the teal and red on the screens left in colour. A name and an
  email address visible in one of them were painted out.

## Develop

```bash
npm install
```

```bash
npm run dev
```

## Deploy

Cloudflare Workers Builds runs `npm run build` and then `npx wrangler deploy` on `main`, and
`npx wrangler preview` on other branches. `wrangler.jsonc` points Workers static assets at `dist/`.
