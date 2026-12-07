/**
 * Quick Link motion kit.
 *
 * Every section imports gsap from here so plugins are registered exactly once:
 *   import { gsap, ScrollTrigger, reduced, ready } from '../../scripts/motion';
 *
 * Declarative helpers (no JS needed in the section):
 *   data-pop               pops the element in when it scrolls into view
 *   data-pop-group         pops each direct child in, staggered
 *   data-pop-delay="0.2"   optional delay in seconds
 *   data-draw              on an <svg> or <path>: strokes draw themselves on
 *   data-letters           splits a heading into letters that jelly in
 *   data-magnet            element leans toward the cursor on hover
 *   data-parallax="0.3"    drifts on scroll (positive = slower than the page)
 *
 * Rule: content is visible by default. Motion only ever enhances it, so the
 * page is complete with JS off and under prefers-reduced-motion.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, SplitText, CustomEase);

// Phone browsers resize the window every time the address bar slides away or back.
// Without this, every scroll animation re-measures mid-scroll and the page jumps.
ScrollTrigger.config({ ignoreMobileResize: true });

/**
 * Run a callback when the viewport WIDTH changes (rotation, real window resize).
 * Height-only changes are the phone's address bar and must not reset anything.
 */
export function onWidthChange(fn: () => void, wait = 200) {
  let w = window.innerWidth;
  let timer = 0;
  window.addEventListener('resize', () => {
    if (window.innerWidth === w) return;
    w = window.innerWidth;
    clearTimeout(timer);
    timer = window.setTimeout(fn, wait);
  });
}

/** True on phones and tablets, where a finger on the screen usually means "scroll". */
export const touchFirst = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The brand's eases. "bubble" overshoots like a balloon settling. */
CustomEase.create('bubble', 'M0,0 C0.2,0 0.26,1.38 0.5,1.12 0.68,0.93 0.82,1 1,1');
export const EASE = {
  pop: 'back.out(2.2)',
  bubble: 'bubble',
  jelly: 'elastic.out(1, 0.45)',
  out: 'expo.out',
} as const;

/** Run after the DOM and fonts are ready (fonts matter for SplitText). */
export function ready(fn: () => void) {
  const go = () => {
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    const wait = fonts ? Promise.race([fonts.ready, new Promise((r) => setTimeout(r, 1200))]) : Promise.resolve();
    wait.then(() => fn());
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
  else go();
}

/** Squash-and-stretch tap feedback for any element. */
export function jelly(el: Element, strength = 1) {
  if (reduced) return;
  gsap
    .timeline({ overwrite: true })
    .to(el, { scaleX: 1 + 0.12 * strength, scaleY: 1 - 0.12 * strength, duration: 0.09, ease: 'power2.out' })
    .to(el, { scaleX: 1, scaleY: 1, duration: 0.7, ease: EASE.jelly });
}

/** Comic sparks radiating from a point (viewport coords). */
export function sparks(x: number, y: number, count = 7, color?: string) {
  if (reduced) return;
  for (let i = 0; i < count; i++) {
    const s = document.createElement('i');
    s.className = 'spark';
    if (color) s.style.background = color;
    document.body.appendChild(s);
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const near = 14 + Math.random() * 8;
    const far = 46 + Math.random() * 34;
    gsap.fromTo(
      s,
      { x: x + Math.cos(angle) * near - 2, y: y + Math.sin(angle) * near - 7, rotation: (angle * 180) / Math.PI + 90, scaleY: 0.3, opacity: 1 },
      {
        x: x + Math.cos(angle) * far - 2,
        y: y + Math.sin(angle) * far - 7,
        scaleY: 1,
        opacity: 0,
        duration: 0.55 + Math.random() * 0.2,
        ease: 'expo.out',
        onComplete: () => s.remove(),
      },
    );
  }
}

/** NFC-style ripple rings from an element's centre. Returns the timeline. */
export function ripple(target: Element, opts: { color?: string; rings?: number; size?: number } = {}) {
  const { color = 'var(--pop)', rings = 3, size = 220 } = opts;
  const r = target.getBoundingClientRect();
  const tl = gsap.timeline();
  if (reduced) return tl;
  for (let i = 0; i < rings; i++) {
    const ring = document.createElement('i');
    Object.assign(ring.style, {
      position: 'fixed',
      left: `${r.left + r.width / 2 - size / 2}px`,
      top: `${r.top + r.height / 2 - size / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: '50%',
      border: `4px solid ${color}`,
      pointerEvents: 'none',
      zIndex: 'var(--z-toast)',
    });
    document.body.appendChild(ring);
    tl.fromTo(
      ring,
      { scale: 0.15, opacity: 0.95 },
      { scale: 1, opacity: 0, duration: 0.9, ease: 'expo.out', onComplete: () => ring.remove() },
      i * 0.14,
    );
  }
  return tl;
}

function initDeclarative() {
  if (reduced) return;

  // data-pop: single element pops in
  gsap.utils.toArray<HTMLElement>('[data-pop]').forEach((el) => {
    gsap.from(el, {
      scale: 0.6,
      opacity: 0,
      rotation: gsap.utils.random(-6, 6),
      duration: 0.7,
      delay: Number(el.dataset.popDelay || 0),
      ease: EASE.pop,
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });

  // data-pop-group: children pop in one after another
  gsap.utils.toArray<HTMLElement>('[data-pop-group]').forEach((group) => {
    const kids = Array.from(group.children);
    if (!kids.length) return;
    gsap.from(kids, {
      y: 40,
      scale: 0.7,
      opacity: 0,
      duration: 0.65,
      delay: Number(group.dataset.popDelay || 0),
      ease: EASE.pop,
      stagger: Math.min(0.09, 0.5 / kids.length),
      scrollTrigger: { trigger: group, start: 'top 85%', once: true },
    });
  });

  // data-draw: hand-drawn doodles ink themselves in
  gsap.utils.toArray<SVGElement>('[data-draw]').forEach((el) => {
    const shapes = el.matches('path,line,polyline,circle,ellipse,rect')
      ? [el]
      : Array.from(el.querySelectorAll('path,line,polyline,circle,ellipse'));
    if (!shapes.length) return;
    gsap.from(shapes, {
      drawSVG: '0%',
      duration: 0.8,
      delay: Number((el as unknown as HTMLElement).dataset.popDelay || 0),
      ease: 'power2.inOut',
      stagger: 0.08,
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });

  // data-letters: bubble letters land one by one
  gsap.utils.toArray<HTMLElement>('[data-letters]').forEach((el) => {
    const split = SplitText.create(el, { type: 'words,chars', aria: 'auto' });
    gsap.from(split.chars, {
      yPercent: 70,
      scaleY: 0.3,
      scaleX: 1.3,
      opacity: 0,
      transformOrigin: '50% 100%',
      duration: 0.75,
      ease: EASE.jelly,
      stagger: Math.min(0.035, 0.7 / split.chars.length),
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });

  // data-parallax: gentle scroll drift
  gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
    const amount = Number(el.dataset.parallax || 0.2);
    gsap.fromTo(
      el,
      { yPercent: -30 * amount },
      {
        yPercent: 30 * amount,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
      },
    );
  });

  // data-magnet: lean toward the cursor (fine pointers only)
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    gsap.utils.toArray<HTMLElement>('[data-magnet]').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'elastic.out(1, 0.5)' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'elastic.out(1, 0.5)' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.25);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.25);
      });
      el.addEventListener('pointerleave', () => {
        xTo(0);
        yTo(0);
      });
    });
  }
}

function initGlobalDelight() {
  if (reduced) return;
  // Every button press throws sparks. Small, fast, never blocks the click.
  document.addEventListener('pointerdown', (e) => {
    const t = (e.target as Element | null)?.closest('.btn, [data-sparks]');
    if (t) sparks(e.clientX, e.clientY, 7);
  });
}

declare global {
  interface Window {
    __qlMotion?: boolean;
  }
}

if (!window.__qlMotion) {
  window.__qlMotion = true;
  ready(() => {
    initDeclarative();
    initGlobalDelight();
    // Fonts and images can shift layout after first paint.
    window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  });
}

export { gsap, ScrollTrigger, DrawSVGPlugin, SplitText };
