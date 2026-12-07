# Quick Link

The website for **Quick Link**, a personalised, 3D-printed NFC keychain made by a Transition Year enterprise team.

> Your keychain. Your choice. Tap and go!

One page, built from the team's poster (`reference/poster.jpeg`): a swinging keychain you can flick, a tap demo for every use, a scroll-driven "how we make it", an order builder, a reprogramming tutorial, about and FAQs.

## Run it

Needs [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # production site in dist/
npm run preview  # check the production build locally
```

## Change the content

Almost everything you'd want to edit is in **one file: [`src/data/site.ts`](src/data/site.ts)**. Text, the seven uses, the three steps, FAQs, tutorial steps, price and contact details all live there.

### Before launch

These were not in the original brief and are marked `PLACEHOLDER` in `site.ts`:

| What | Where | Now |
|---|---|---|
| Price per keychain | `shop.price` | `6` (a guess) |
| Email that receives orders | `contact.email` | `hello@quicklink.example` (not real) |
| Instagram | `contact.instagram` | empty, so the link is hidden |
| Team members | `about.team` | empty, so no name badges show |
| School name | `about.school` | empty, so it isn't mentioned |
| About text | `about.story` | a draft, rewrite it in your own words |

Also worth a read before launch: the FAQ answers and the tutorial steps, to make sure they match how your keychains behave.

More print colours? Add them to `shop.colours` and a colour picker appears in the shop.

### How orders work

There is no payment system or server. The order form builds a tidy summary and opens the visitor's email app, addressed to `contact.email`, with the order filled in. They press send, and the team replies to arrange payment and collection. A "Copy order" button covers people whose email app doesn't open.

## Put it online

`npm run build` produces a plain static site in `dist/`. Any static host works: Netlify, Vercel, Cloudflare Pages or GitHub Pages. On Netlify or Vercel, import this repository and accept the defaults (build command `npm run build`, output folder `dist`).

Once you have a web address, set `site` in `astro.config.mjs` so link previews use the full URL.

## How it's built

- [Astro](https://astro.build): static output, no framework at runtime.
- [GSAP](https://gsap.com): all animation, through one shared kit in `src/scripts/motion.ts`.
- Fonts are bundled (Bagel Fat One, Shantell Sans, Fredoka). Nothing loads from other sites.

```
src/
  data/site.ts          all content and settings
  styles/global.css     colours, type, buttons, shared helpers
  scripts/motion.ts     animation kit (eases, sparks, ripple, scroll reveals)
  components/           Keychain, Wordmark, Cloud, Burst, Doodle, Seam, Nav
  components/sections/  one file per section of the page
  scripts/sections/     the animation for each section
  pages/index.astro     the page: sections in order, with the seams between them
```

`DESIGN.md` explains the visual system and motion rules. `PRODUCT.md` covers who the site is for and how it should sound.

Every animation has a reduced-motion version, and the page reads fine with JavaScript switched off.

`scripts/shot.mjs` takes browser screenshots for checking changes (`node scripts/shot.mjs / out.png --mobile`). It uses the Chrome already installed on your computer.
