#!/usr/bin/env node
/**
 * Screenshot helper for checking work in a real browser.
 *
 *   node scripts/shot.mjs <url-or-path> <out.png> [options]
 *
 *   --w 1440            viewport width  (default 1440)
 *   --h 900             viewport height (default 900)
 *   --full              full-page capture (scrolls through first so scroll reveals fire)
 *   --y 1200            scroll to this Y before capturing the viewport
 *   --sel "#buy"        scroll this element into view (top of viewport) before capturing
 *   --click ".btn"      click a selector before capturing (repeatable)
 *   --hover ".btn"      hover a selector before capturing
 *   --wait 800          extra ms to wait before capturing (default 900)
 *   --reduced           emulate prefers-reduced-motion: reduce
 *   --mobile            phone preset: 390x844, touch, DPR 2
 *   --eval "js"         run JS in the page before capturing
 *
 * A path like /dev/hero is resolved against http://localhost:4321.
 * Console errors and page errors are printed, so a clean run prints only "saved".
 */
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
if (args.length < 2) {
  console.error('usage: node scripts/shot.mjs <url-or-path> <out.png> [--w N] [--h N] [--full] [--y N] [--sel S] [--click S] [--wait ms] [--reduced] [--mobile]');
  process.exit(1);
}
const [target, out] = args;
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const all = (name) => args.flatMap((a, i) => (a === `--${name}` ? [args[i + 1]] : []));
const flag = (name) => args.includes(`--${name}`);

const mobile = flag('mobile');
const width = Number(opt('w', mobile ? 390 : 1440));
const height = Number(opt('h', mobile ? 844 : 900));
const url = target.startsWith('http') ? target : `http://localhost:${process.env.PORT || 4321}${target}`;

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: mobile ? 2 : 1,
  hasTouch: mobile,
  isMobile: mobile,
  reducedMotion: flag('reduced') ? 'reduce' : 'no-preference',
});
const page = await context.newPage();
page.on('console', (m) => m.type() === 'error' && console.log('[console error]', m.text()));
page.on('pageerror', (e) => console.log('[page error]', e.message));

await page.goto(url, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);

if (flag('full')) {
  // Walk the page so scroll-triggered reveals have all fired.
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.6;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 140));
    }
    window.scrollTo(0, 0);
  });
}
const sel = opt('sel');
if (sel) await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: 'start', behavior: 'instant' }), sel);
const y = opt('y');
if (y) await page.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), Number(y));
const js = opt('eval');
if (js) await page.evaluate(js);
for (const s of all('click')) {
  await page.click(s);
  await page.waitForTimeout(350);
}
const hover = opt('hover');
if (hover) await page.hover(hover);

await page.waitForTimeout(Number(opt('wait', 900)));
await page.screenshot({ path: out, fullPage: flag('full') });

const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
if (overflow > 1) console.log(`[warning] page is ${overflow}px wider than the viewport (horizontal overflow)`);

await browser.close();
console.log('saved', out);
