/**
 * WHAT IT IS: the exploded keychain + the three cloud steps.
 *
 * The markup is drawn exploded and fully visible. Here we:
 *  - pull the layers together and let the scroll float them apart (scrub on
 *    wide screens, a one-shot open on phones), inking each callout in turn;
 *  - pair parts with callouts on click (jelly + highlight);
 *  - puff the three steps in as a hand-over sequence.
 */
import { gsap, reduced, ready, EASE, jelly, ripple } from '../motion';

type PartId = 'ring' | 'top' | 'chip' | 'base';
const ORDER: PartId[] = ['ring', 'top', 'chip', 'base'];
/** How far each part travels from its exploded spot to sit assembled (SVG units). */
const ASSEMBLED: Record<PartId, number> = { ring: 150, top: 134, chip: 6, base: -120 };
/** Parts already carry translate(0 y) in markup, which GSAP reads as y, so offsets must be relative. */
const rel = (n: number) => (n >= 0 ? `+=${n}` : `-=${-n}`);

ready(() => {
  const root = document.querySelector<HTMLElement>('#what.whatitis');
  if (!root) return;
  initAnatomy(root);
  initSteps(root);
});

function initAnatomy(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('.wi-stage');
  if (!stage) return;
  const part = (id: PartId) => root.querySelector<SVGGElement>(`.wi-part[data-part="${id}"]`)!;
  const body = (id: PartId) => part(id).querySelector<SVGGElement>('.wi-part__body')!;
  const btn = (id: PartId) => root.querySelector<HTMLButtonElement>(`.wi-co__btn[data-part="${id}"]`)!;
  const co = (id: PartId) => root.querySelector<HTMLElement>(`.wi-co[data-part="${id}"]`)!;
  const arrow = (id: PartId) => root.querySelector<SVGGElement>(`.wi-arrow[data-for="${id}"]`);
  const badge = (id: PartId) => root.querySelector<SVGGElement>(`.wi-badge[data-for="${id}"]`);

  // ---- Pairing: tap a part or its note ----
  let active: PartId | null = null;
  const setActive = (id: PartId) => {
    const same = active === id;
    active = same ? null : id;
    for (const p of ORDER) {
      const on = p === active;
      part(p).classList.toggle('is-active', on);
      btn(p).setAttribute('aria-pressed', String(on));
      arrow(p)?.classList.toggle('is-active', on);
      badge(p)?.classList.toggle('is-active', on);
    }
    if (same) return;
    jelly(body(id), 1.3);
    jelly(btn(id), 0.8);
    if (id === 'chip') ripple(body('chip'), { color: 'var(--blue)', size: 170, rings: 3 });
  };
  if (!reduced) gsap.set(ORDER.map(body), { transformOrigin: '50% 50%' });
  for (const p of ORDER) {
    btn(p).addEventListener('click', () => setActive(p));
    part(p).addEventListener('click', () => setActive(p));
  }

  if (reduced) return;

  // ---- Explode on scroll ----
  const mm = gsap.matchMedia();
  mm.add({ wide: '(min-width: 641px)', narrow: '(max-width: 640px)' }, (ctx) => {
    const wide = Boolean(ctx.conditions?.wide);
    const tl = gsap.timeline({
      defaults: { ease: 'back.out(1.25)' },
      scrollTrigger: wide
        ? { trigger: stage, start: 'top 80%', end: 'center 42%', scrub: 0.9 }
        : { trigger: stage, start: 'top 72%', once: true },
    });

    // Layers: the top lifts off with the ring trailing; the base drops away.
    tl.from(part('top'), { y: rel(ASSEMBLED.top), duration: 1 }, 0)
      .from(part('ring'), { y: rel(ASSEMBLED.ring), duration: 1.15 }, 0)
      .from(part('base'), { y: rel(ASSEMBLED.base), duration: 1 }, 0.05)
      .from(
        part('chip'),
        { y: rel(ASSEMBLED.chip), scale: 0.55, transformOrigin: '50% 50%', duration: 0.8, ease: 'back.out(2.4)' },
        0.3,
      )
      .from(root.querySelector('.wi-dots'), { scale: 0.6, opacity: 0, duration: 1, ease: 'power2.out' }, 0);

    if (wide) {
      // Each note inks in: arrow draws toward its part, then the words land.
      ORDER.forEach((p, i) => {
        const at = 0.75 + i * 0.32;
        const a = arrow(p);
        if (a) {
          // Round caps leave a dot at 0% length, so fade the strokes in as they draw.
          tl.from(a, { opacity: 0, duration: 0.08, ease: 'none' }, at).from(
            a.querySelectorAll('path'),
            { drawSVG: '0%', duration: 0.3, stagger: 0.14, ease: 'power2.inOut' },
            at,
          );
        }
        tl.from(
          co(p),
          { opacity: 0, scale: 0.7, x: p === 'top' || p === 'base' ? 20 : -20, duration: 0.35, ease: EASE.pop },
          at + 0.12,
        );
      });
      tl.from(root.querySelector('.wi-hint'), { opacity: 0, y: 10, duration: 0.3 }, 1.9);
    } else {
      tl.from(
        root.querySelectorAll('.wi-badge'),
        { scale: 0, transformOrigin: '50% 50%', duration: 0.45, stagger: 0.12, ease: EASE.pop },
        0.85,
      );
    }
    tl.from(
      root.querySelector('.wi-burst'),
      { scale: 0, rotation: -40, duration: 0.5, ease: EASE.pop, transformOrigin: '50% 50%' },
      wide ? 2.05 : 1.2,
    );
  });
}

// ---- Steps: themed icon moves ----
function moveTicks(step: Element) {
  const tl = gsap.timeline();
  const ticks = step.querySelectorAll('.wi-tick');
  const lines = step.querySelectorAll('.wi-ln');
  ticks.forEach((t, i) => {
    tl.fromTo(t, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.2, ease: 'power1.out' }, i * 0.2);
    tl.fromTo(lines[i], { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.22, ease: 'power1.inOut' }, i * 0.2 + 0.1);
  });
  return tl;
}
function moveWaves(step: Element) {
  const arcs = Array.from(step.querySelectorAll('.wi-arc')).reverse(); // inner first
  const tl = gsap.timeline();
  for (let k = 0; k < 2; k++) {
    tl.fromTo(
      arcs,
      { opacity: 0.2, scale: 0.75 },
      { opacity: 1, scale: 1, svgOrigin: '68 100', duration: 0.45, stagger: 0.11, ease: EASE.pop },
      k * 0.55,
    );
  }
  return tl;
}
function moveTap(step: Element) {
  const phone = step.querySelector('.wi-phone');
  const tl = gsap.timeline();
  tl.fromTo(phone, { rotation: 14 }, { rotation: -5, svgOrigin: '66 116', duration: 0.28, ease: 'power3.in' })
    .to(phone, { rotation: 0, svgOrigin: '66 116', duration: 0.7, ease: EASE.jelly })
    .fromTo(step.querySelectorAll('.wi-shout path'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.25, stagger: 0.06 }, '<')
    .fromTo(
      step.querySelector('.wi-notif'),
      { scale: 0 },
      { scale: 1, transformOrigin: '50% 50%', duration: 0.5, ease: EASE.pop },
      '<0.05',
    );
  return tl;
}
const MOVES = [moveTicks, moveWaves, moveTap];

function initSteps(root: HTMLElement) {
  const list = root.querySelector<HTMLElement>('.wi-steps');
  if (!list || reduced) return;
  const steps = Array.from(list.querySelectorAll<HTMLElement>('.wi-step'));

  const tl = gsap.timeline({ scrollTrigger: { trigger: list, start: 'top 78%', once: true } });
  steps.forEach((step, i) => {
    const cloud = step.querySelector('.wi-step__cloud');
    const icon = step.querySelector('.wi-step__icon');
    const words = step.querySelectorAll('.wi-pill, .wi-step__text');
    const arrowEl = step.querySelector('.wi-step__arrow');
    const at = i === 0 ? 0 : '>-0.15';

    // Puff: squashed flat, then springs up like dough rising.
    tl.fromTo(
      cloud,
      { scaleX: 0.5, scaleY: 0.25, transformOrigin: '50% 85%' },
      { scaleX: 1, scaleY: 1, duration: 0.75, ease: EASE.jelly },
      at,
    )
      .from(cloud, { opacity: 0, duration: 0.15 }, '<')
      .from(icon, { scale: 0, rotation: -25, y: 30, transformOrigin: '50% 100%', duration: 0.5, ease: EASE.pop }, '<0.12')
      .from(words, { y: 14, opacity: 0, scale: 0.85, stagger: 0.08, duration: 0.4, ease: EASE.pop }, '<0.08')
      .add(MOVES[i](step), '<0.15');
    if (arrowEl) {
      // Hand-over: the arrow draws itself toward the next cloud.
      tl.from(arrowEl.querySelectorAll('path'), { drawSVG: '0%', duration: 0.35, stagger: 0.12, ease: 'power2.inOut' }, '>-0.35').from(
        arrowEl,
        { x: -12, duration: 0.5, ease: EASE.pop },
        '<',
      );
    }
  });

  // Replay a step's little move on hover (after the intro has run).
  steps.forEach((step, i) => {
    let running: gsap.core.Timeline | null = null;
    step.addEventListener('pointerenter', (e) => {
      if ((e as PointerEvent).pointerType !== 'mouse' || tl.isActive() || running?.isActive()) return;
      const icon = step.querySelector('.wi-step__icon');
      if (icon) jelly(icon, 0.7);
      running = MOVES[i](step);
    });
  });
}
