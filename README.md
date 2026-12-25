# Typegrid

A portfolio page for Typegrid, a 12-column grid system released in 2013 and featured on
[Best of Behance](https://www.behance.net/gallery/9386529/Typegrid) on September 13, 2013.

## The page

It has one idea. The hero is the 2013 poster, twelve translucent bars over large type, and on
desktop those bars are the page's real columns. Everything after it divides the same twelve again:

- **Twelve, four and thirteen:** the introduction, counted instead of written: twelve columns, bars as long
  as the four default numbers, and thirteen days, on two lines with one cell left empty.
- **Six:** the poster's bar at twice the width, stepping down the page.
- **Four:** the default grid in red with a second grid in teal over it, one of its four numbers
  changed. Where they overlap, the two multiply.
- **Three, two and one:** the 2013 site on three phones, two tablets and a laptop, with the width of each
  in pixels set across them: 320, 1024 and 1280.
- **How I came to the grid:** my own story, from the magazines of a bookstore in Seoul to Typegrid, with five
  of my photographs in full color, and a note on what this page is for. The eight magazine covers are drawn in
  `src/story.js`.
- **Basel and Zürich:** nine of my photographs from the summer of 2024 in black and white, with the place
  and a line about it. Red is kept for a poster, an arrow and the fire station's letters. The ticket
  machine keeps its own colors, and the children's hospital is in full color, because its bands are what
  the line is about. The hospital and the three with red are AVIF files, because WebP blurs the edges of a
  color.
- **After the photographs:** six plates made from what is in them, all in black, white and red: a street
  through twelve columns, arrows that turn to a red square, railroad tracks with a train every hour, six
  street posters, the 26 cantons in the order they joined, and a façade whose windows spell Basel and
  Zürich. They are in `src/swiss.js` and `src/styles/swiss.css`. The trains are three of the
  Swiss railroads, seen from above: the Twindexx of the IC 3, a Re 460 with double-deck coaches, and the
  tilting ICN. Their seven cars are generated images, in `src/assets/trains`.
- **Three artworks made from the logo**, at the end of the page: the logo at twelve weights, its two halves
  coming apart and closing again, and towers with every floor turned a little further than the last. They
  are in `src/mark.js` and `src/styles/mark.css`.
- **The mark**, eight columns wide.

Between and after those come the decorative plates, all drawn from the same columns and colors:
light, arches, posters, pages, quarter circles, needles, blocks, burst, loose, strings, half
step, pleats, ridges and overprint. Then a set made of lettering: calendar, rag, less and more,
search, eight paperbacks, basket, twelve stamps, figure, twelve record sleeves, underground, noon
and hours. The eighteen posters, the paperbacks, the stamps, the sleeves and the underground map are
inline SVG, drawn at the size they have on the full page. Each plate is one commented `<section>` in
`index.html` and can be deleted on its own. Its `id` is its name, so `/#calendar` goes straight to
it.

A few rules hold it together: three type sizes (the poster, the messages and the text), one
typeface, one text color, red and teal only for the grid and the mark, and every element starting on
a column line. The word search is the one place with another typeface: Archivo, at its widest.

The stamps are twelve summits, five in Korea and seven in Switzerland, from the lowest to the highest:
Gwanaksan, Bukhansan, Seoraksan, Rigi, Jirisan, Hallasan, Säntis, Titlis, Eiger, Jungfrau, Matterhorn
and Dufourspitze. The number on each one is its height in meters.

A message is the short line that opens a section. It gets the class `message`: 32px on a desktop,
28px on a tablet and 24px on a phone, in weight 500. Facts and longer paragraphs stay at 17px.
"Show the grid" in the masthead, or the `G` key, lays the twelve columns over the page.

## How it is built

- [Vite](https://vite.dev) with plain HTML and CSS. A few lines of JavaScript draw the grid overlay, and
  `src/art.js` draws the plates that CSS cannot (such as needles, pleats and ridges) on canvas. A
  canvas that falls below 25 frames a second lowers its own resolution until it keeps up. The plates made
  of lettering are in `src/type.js` and `src/styles/type.css`, and
  the printed matter (paperbacks, stamps, map) is styled in `src/styles/paper.css`.
- `public/typegrid.css` is the grid itself: CSS Grid driven by four custom properties. The page
  links this exact file and offers it as a download.
- Every bar is a CSS gradient. The bars part as they scroll in (CSS scroll-driven animation)
  and then keep drifting slowly. Every section moves a little on its own, and stops while it is off the
  screen. With reduced motion, everything is still.
- Inter (variable), self-hosted through Fontsource, in weights 400, 500 and 600.
- The photographs of the 2013 site in `src/assets/` are the original 2013 Behance images, cropped and graded to
  black and white with only the teal and red on the screens left in color. A name and an
  email address visible in one of them were painted out.

## Sources for the story

- The bookstore: Youngpoong opened its Gangnam branch in Central City, at the Express Bus Terminal, in 2000
  ([Weekly Kyunghyang](https://weekly.khan.co.kr/article/201805141354011)), with 800,000 books
  ([Seoul Shinmun](https://www.seoul.co.kr/news/2000/09/09/20000909017001)).
- [Design Seoul](https://mediahub.seoul.go.kr/archives/166579), the city's design headquarters, 2007
- [World Design Capital Seoul 2010](https://wdo.org/programmes/wdc/past-cities/wdcseoul2010/)
- [Seoul Design Olympiad 2009](https://www.theicod.org/en/activities/member-events/seoul-design-olympiad-2009)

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
