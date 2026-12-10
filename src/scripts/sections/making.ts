/**
 * HOW WE MAKE IT: motion.
 *
 * One timeline per drawn scene, built from the same recipe. Time units:
 *   0 -> 1  Design        (label s0 at 1)
 *   1 -> 2  3D print      (label s1 at 2)
 *   2 -> 3  Add the chip  (label s2 at 3)
 *   3 -> 4  Programme & test (label s3 at 4)
 *
 * Desktop: the big stage's timeline is scrubbed by scroll (CSS sticky stage,
 * so there is no pin spacer and no layout shift). Phones: each small scene
 * plays its own stage once as it scrolls in. Reduced motion: nothing runs; the
 * server already drew every scene in its finished state.
 */
import { gsap, ScrollTrigger, ready, EASE, jelly, sparks } from '../motion';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';

gsap.registerPlugin(MotionPathPlugin);

const DESK = '(min-width: 900px) and (prefers-reduced-motion: no-preference)';
const MOB = '(max-width: 899.98px) and (prefers-reduced-motion: no-preference)';

const C = { x: 300, y: 374, r: 130 };
const TAB = { y: 236, r: 26 };
const RAIL = 74; // rail sits this far above the nozzle tip
const BUILD_FROM = 520;
const BUILD_TO = 200;
const filD = (hx: number, hy: number) => `M 520 84 C 470 124 ${hx + 80} ${hy - 170} ${hx} ${hy - 104}`;

type Scene = {
  tl: gsap.core.Timeline;
  swing: Element;
  squash: Element;
  svg: SVGSVGElement;
  sync: () => void;
};

/** Half-width of the keychain silhouette at height y (disc + loop). */
function halfWidth(y: number) {
  let w = 0;
  if (Math.abs(y - C.y) < C.r) w = Math.sqrt(C.r ** 2 - (y - C.y) ** 2);
  if (Math.abs(y - TAB.y) < TAB.r) w = Math.max(w, Math.sqrt(TAB.r ** 2 - (y - TAB.y) ** 2));
  return Math.max(w - 8, 6);
}

function buildScene(svg: SVGSVGElement, onTap?: () => void): Scene {
  const q = (s: string) => svg.querySelector(s) as SVGElement;
  const qa = (s: string) => Array.from(svg.querySelectorAll<SVGElement>(s));

  const hint = svg.querySelector('.mk-hint');
  const grid = q('.mk-grid');
  const outline = q('.mk-outline');
  const discPath = q('.mk-outline__disc');
  const outlineRest = qa('.mk-outline__rest');
  const dims = q('.mk-dims');
  const dimLines = qa('.mk-dims path');
  const labels = qa('.mk-dims text');
  const cursor = q('.mk-cursor');
  const bed = q('.mk-bed');
  const rail = q('.mk-rail');
  const head = q('.mk-head');
  const filG = q('.mk-fil');
  const fil = qa('.mk-fil path');
  const spool = q('.mk-spool');
  const kc = q('.mk-kc');
  const swing = q('.mk-swing');
  const ring = qa('.mk-ringpart');
  const disc = q('.mk-disc');
  const squash = q('.mk-squash');
  const front = q('.mk-front');
  const back = q('.mk-back');
  const build = q('.mk-build');
  const layers = q('.mk-layers');
  const face = q('.mk-face');
  const arcs = qa('.mk-face path');
  const chip = q('.mk-chip');
  const note = q('.mk-note');
  const noteDraw = qa('.mk-note__draw');
  const noteWipe = q('.mk-note__wipe');
  const noteArrow = q('.mk-note__arrow');
  const pulse = qa('.mk-pulse path');
  const pulseG = q('.mk-pulse');
  const phone = q('.mk-phone');
  const tick = q('.mk-tick');
  const tickMark = q('.mk-tick__mark');
  const screen = q('.mk-screen');
  const spk = qa('.mk-spark');

  /* ---- starting state (t = 0): an empty blueprint ----
     The server drew some groups with a transform attribute for their static
     pose. Clear those (and GSAP's cache) so origins never get compensated. */
  [kc, phone, head, rail, spool, cursor].forEach((el) => {
    if (!el) return;
    if (!el.dataset.mkT) el.dataset.mkT = el.getAttribute('transform') || '';
    gsap.set(el, { clearProps: 'transform' });
  });
  if (hint) gsap.set(hint, { autoAlpha: 1, y: 0 });
  gsap.set(grid, { opacity: 1 });
  gsap.set(outline, { autoAlpha: 0 });
  gsap.set([discPath, ...outlineRest], { drawSVG: '0%' });
  gsap.set(dims, { autoAlpha: 1 });
  gsap.set(dimLines, { drawSVG: '0%' });
  gsap.set(labels, { autoAlpha: 0, scale: 0.6, transformOrigin: '0% 70%' });
  gsap.set(cursor, { autoAlpha: 0, x: C.x, y: C.y - C.r });
  gsap.set(bed, { autoAlpha: 0, scaleX: 0, transformOrigin: '50% 50%' });
  gsap.set(head, { autoAlpha: 0, x: C.x, y: 360 });
  gsap.set(rail, { autoAlpha: 0, y: 360 - RAIL });
  gsap.set(filG, { autoAlpha: 0 });
  gsap.set(spool, { autoAlpha: 0, x: 548, y: 64, scale: 0.3, rotation: 0, transformOrigin: '50% 50%' });
  gsap.set(kc, { x: 0, y: 0, scale: 1, svgOrigin: '300 560', smoothOrigin: false });
  gsap.set(swing, { rotation: 0, svgOrigin: '300 12', smoothOrigin: false });
  gsap.set(ring, { autoAlpha: 0, y: -110 });
  gsap.set(disc, { scaleX: 1, svgOrigin: '300 374', smoothOrigin: false });
  gsap.set(squash, { scaleX: 1, scaleY: 1, svgOrigin: '300 374', smoothOrigin: false });
  gsap.set(front, { autoAlpha: 1 });
  gsap.set(build, { attr: { y: BUILD_FROM } });
  gsap.set(layers, { opacity: 1 });
  gsap.set(face, { autoAlpha: 0 });
  gsap.set(arcs, { drawSVG: '0%' });
  gsap.set(back, { autoAlpha: 0 });
  gsap.set(chip, { autoAlpha: 0, y: -420, scaleX: 1, scaleY: 1, transformOrigin: '50% 100%' });
  gsap.set(note, { autoAlpha: 0 });
  gsap.set([...noteDraw, noteArrow], { drawSVG: '0%' });
  gsap.set(noteWipe, { attr: { width: 0 } });
  gsap.set(pulseG, { autoAlpha: 1 });
  gsap.set(pulse, { autoAlpha: 0, scale: 0.4, svgOrigin: '350 396', smoothOrigin: false });
  gsap.set(phone, { autoAlpha: 0, x: 760, y: 384, rotation: 26, transformOrigin: '50% 50%' });
  gsap.set(tick, { scale: 0, transformOrigin: '50% 50%' });
  gsap.set(tickMark, { drawSVG: '0%' });
  gsap.set(screen, { autoAlpha: 0 });
  gsap.set(spk, { scale: 0, svgOrigin: '74 -126', smoothOrigin: false });

  // The rail and filament follow the print head wherever it goes.
  const sync = () => {
    const hx = Number(gsap.getProperty(head, 'x'));
    const hy = Number(gsap.getProperty(head, 'y'));
    gsap.set(rail, { y: hy - RAIL });
    const d = filD(hx, hy);
    fil.forEach((p) => p.setAttribute('d', d));
  };

  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' }, onUpdate: sync });

  /* ---- 1. Design: the outline inks itself in, cursor on the pen ---- */
  if (hint) tl.to(hint, { autoAlpha: 0, y: -16, duration: 0.07 }, 0.314);
  tl.set(outline, { autoAlpha: 1 }, 0.37);
  tl.to(cursor, { autoAlpha: 1, duration: 0.028 }, 0.356);
  tl.to(discPath, { drawSVG: '100%', duration: 0.28, ease: 'none' }, 0.37);
  tl.to(cursor, { motionPath: { path: discPath.getAttribute('d') || '' }, duration: 0.28, ease: 'none' }, 0.37);
  tl.to(cursor, { x: 300, y: 210, duration: 0.042, ease: 'power1.inOut' }, 0.65);
  tl.to(outlineRest, { drawSVG: '100%', duration: 0.084, stagger: 0.035, ease: 'power1.inOut' }, 0.65);
  tl.to(cursor, { x: 470, y: 496, duration: 0.126, ease: 'power2.inOut' }, 0.734);
  tl.to(dimLines, { drawSVG: '100%', duration: 0.07, stagger: 0.01, ease: 'power1.inOut' }, 0.734);
  tl.to(labels, { autoAlpha: 1, scale: 1, duration: 0.084, stagger: 0.035, ease: EASE.pop }, 0.804);
  tl.addLabel('s0', 1);

  /* ---- 2. 3D print: white builds up in layers, then the blue contactless symbol ---- */
  tl.to(dims, { autoAlpha: 0, duration: 0.06 }, 1.03);
  tl.to(cursor, { autoAlpha: 0, x: 540, y: 560, duration: 0.08 }, 1.03);
  tl.to(outline, { opacity: 0.35, duration: 0.08 }, 1.05);
  tl.to(grid, { opacity: 0.5, duration: 0.08 }, 1.05);
  tl.to(bed, { autoAlpha: 1, scaleX: 1, duration: 0.1, ease: EASE.pop }, 1.06);
  tl.to([head, rail], { autoAlpha: 1, duration: 0.03 }, 1.08);
  tl.to(head, { y: BUILD_FROM - 6, duration: 0.14, ease: 'bounce.out' }, 1.08);
  tl.to(spool, { autoAlpha: 1, scale: 1, duration: 0.1, ease: EASE.pop }, 1.1);
  tl.to(filG, { autoAlpha: 1, duration: 0.04 }, 1.16);

  const B0 = 1.24;
  const BD = 0.42;
  const passes = 16;
  const frames: gsap.TweenVars[] = [];
  for (let i = 1; i <= passes; i++) {
    const y = BUILD_FROM - ((BUILD_FROM - BUILD_TO) * i) / passes;
    const w = halfWidth(y);
    frames.push({ x: C.x + (i % 2 ? -w : w), y, duration: BD / passes, ease: 'none' });
  }
  tl.to(build, { attr: { y: BUILD_TO }, duration: BD, ease: 'none' }, B0);
  tl.to(head, { keyframes: frames }, B0);
  tl.to(spool, { rotation: 720, duration: BD + 0.24, ease: 'none' }, B0);

  let ft = B0 + BD + 0.02;
  tl.set(face, { autoAlpha: 1 }, ft);
  arcs.forEach((a) => {
    const d = a.getAttribute('d') || '';
    const m = d.match(/M\s*([-\d.]+)\s+([-\d.]+)/);
    // four arcs have to fit before the 's1' label at 2
    tl.to(head, { x: Number(m?.[1]), y: Number(m?.[2]), duration: 0.02, ease: 'power1.inOut' }, ft);
    ft += 0.02;
    tl.to(head, { motionPath: { path: d }, duration: 0.036, ease: 'none' }, ft);
    tl.to(a, { drawSVG: '100%', duration: 0.036, ease: 'none' }, ft);
    ft += 0.038;
  });
  tl.to(head, { x: 300, y: 150, duration: 0.08, ease: 'power2.inOut' }, ft);
  tl.to(layers, { opacity: 0.45, duration: 0.08 }, ft);
  tl.to(outline, { autoAlpha: 0, duration: 0.05 }, ft);
  tl.addLabel('s1', 2);

  /* ---- 3. Add the chip: flip it over, drop the chip in, squash ---- */
  tl.to(head, { y: -150, duration: 0.12, ease: 'power2.in' }, 2.04);
  tl.to([head, rail], { autoAlpha: 0, duration: 0.03 }, 2.14);
  tl.to(filG, { autoAlpha: 0, duration: 0.04 }, 2.04);
  tl.to(spool, { autoAlpha: 0, scale: 0.3, duration: 0.1, ease: 'back.in(2)' }, 2.06);
  tl.to(bed, { autoAlpha: 0, scaleX: 0, duration: 0.1, ease: 'power2.in' }, 2.1);
  tl.to(disc, { scaleX: 0, duration: 0.08, ease: 'power2.in' }, 2.2);
  tl.set(front, { autoAlpha: 0 }, 2.28);
  tl.set(back, { autoAlpha: 1 }, 2.28);
  tl.to(disc, { scaleX: 1, duration: 0.16, ease: EASE.pop }, 2.28);
  tl.set(chip, { autoAlpha: 1 }, 2.44);
  tl.to(chip, { y: 0, duration: 0.14, ease: 'power3.in' }, 2.44);
  tl.to(chip, { scaleX: 1.28, scaleY: 0.66, duration: 0.03, ease: 'power1.out' }, 2.58);
  tl.to(chip, { scaleX: 1, scaleY: 1, duration: 0.18, ease: EASE.jelly }, 2.61);
  tl.to(squash, { scaleX: 1.03, scaleY: 0.96, duration: 0.03, ease: 'power1.out' }, 2.58);
  tl.to(squash, { scaleX: 1, scaleY: 1, duration: 0.18, ease: EASE.jelly }, 2.61);
  tl.set(note, { autoAlpha: 1 }, 2.7);
  tl.to(noteDraw, { drawSVG: '100%', duration: 0.07, stagger: 0.04, ease: 'power1.inOut' }, 2.7);
  tl.to(noteWipe, { attr: { width: 200 }, duration: 0.12, ease: 'none' }, 2.78);
  tl.to(noteArrow, { drawSVG: '100%', duration: 0.08, ease: 'power1.inOut' }, 2.88);
  tl.addLabel('s2', 3);

  /* ---- 4. Programme & test: flip back, ring on, phone taps ---- */
  tl.to(note, { autoAlpha: 0, duration: 0.05 }, 3.03);
  tl.to(disc, { scaleX: 0, duration: 0.08, ease: 'power2.in' }, 3.06);
  tl.set(back, { autoAlpha: 0 }, 3.14);
  tl.set(front, { autoAlpha: 1 }, 3.14);
  tl.to(disc, { scaleX: 1, duration: 0.16, ease: EASE.pop }, 3.14);
  tl.to(kc, { x: -64, scale: 0.84, duration: 0.16, ease: 'power3.inOut' }, 3.18);
  tl.set(ring, { autoAlpha: 1 }, 3.28);
  tl.to(ring, { y: 0, duration: 0.14, ease: 'bounce.out' }, 3.28);
  tl.set(phone, { autoAlpha: 1 }, 3.42);
  tl.to(phone, { x: 466, rotation: -14, duration: 0.16, ease: EASE.bubble }, 3.42);
  tl.to(phone, { x: 436, y: 380, rotation: -22, duration: 0.05, ease: 'power2.in' }, 3.6);
  tl.to(squash, { scaleX: 0.92, scaleY: 1.06, duration: 0.03, ease: 'power1.out' }, 3.65);
  tl.to(squash, { scaleX: 1, scaleY: 1, duration: 0.18, ease: EASE.jelly }, 3.68);
  if (onTap) tl.call(onTap, [], 3.66);
  tl.to(pulse, { autoAlpha: 1, scale: 1, duration: 0.1, stagger: 0.035, ease: EASE.pop }, 3.66);
  tl.to(phone, { x: 466, y: 384, rotation: -14, duration: 0.12, ease: EASE.bubble }, 3.67);
  tl.to(tick, { scale: 1, duration: 0.09, ease: EASE.pop }, 3.7);
  tl.to(tickMark, { drawSVG: '100%', duration: 0.06, ease: 'power1.inOut' }, 3.76);
  tl.to(screen, { autoAlpha: 1, duration: 0.05 }, 3.8);
  tl.to(spk, { scale: 1, duration: 0.08, stagger: 0.025, ease: EASE.pop }, 3.8);
  tl.set({}, {}, 4);
  tl.addLabel('s3', 4);

  sync();
  return { tl, swing, squash, svg, sync };
}

/** Put the server-drawn static poses back (after a breakpoint change). */
function restorePoses(root: Element) {
  root.querySelectorAll<SVGElement>('[data-mk-t]').forEach((el) => {
    const t = el.dataset.mkT;
    gsap.set(el, { clearProps: 'transform' });
    if (t) el.setAttribute('transform', t);
    delete el.dataset.mkT;
  });
}

/** Pendulum: a kick that settles into a slow idle sway. */
function makeSwing(swing: Element) {
  const idle = gsap.timeline({ repeat: -1, yoyo: true }).fromTo(swing, { rotation: -2.5 }, { rotation: 2.5, duration: 1.7, ease: 'sine.inOut' });
  const tl = gsap.timeline({ paused: true });
  tl.to(swing, { rotation: 9, duration: 0.45, ease: 'sine.out' })
    .to(swing, { rotation: -6, duration: 0.8, ease: 'sine.inOut' })
    .to(swing, { rotation: 4, duration: 0.7, ease: 'sine.inOut' })
    .to(swing, { rotation: -2.5, duration: 0.7, ease: 'sine.inOut' })
    .add(idle);
  return tl;
}

/** Viewport coords of an SVG user-space point. */
function svgPoint(svg: SVGSVGElement, x: number, y: number) {
  const m = svg.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  return { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f };
}

function initDesktop(section: HTMLElement) {
  const svg = section.querySelector<SVGSVGElement>('.mk-svg[data-big]');
  const stage = section.querySelector<HTMLElement>('[data-mk-stage]');
  const chain = section.querySelector<HTMLElement>('[data-mk-chain]');
  const steps = Array.from(section.querySelectorAll<HTMLElement>('[data-mk-step]'));
  if (!svg || !stage || steps.length !== 4) return;

  const links = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-mk-go]'));
  const fills = links.map((b) => b.querySelector<SVGElement>('.mk-chain__fill'));
  const bars = Array.from(section.querySelectorAll<HTMLElement>('.mk-chain__bar'));

  let st: ScrollTrigger | undefined;
  const scene = buildScene(svg, () => {
    // Real sparks only on the way down, and only if the stage is on screen.
    if (!st || st.direction !== 1) return;
    const p = svgPoint(svg, 352, 380);
    if (p.y > 0 && p.y < window.innerHeight) sparks(p.x, p.y, 8);
  });
  const { tl } = scene;

  /* swing once finished */
  let swinging: gsap.core.Timeline | null = null;
  let onScreen = true;
  const startSwing = () => {
    if (swinging) return;
    swinging = makeSwing(scene.swing);
    if (onScreen) swinging.play();
  };
  const stopSwing = () => {
    if (!swinging) return;
    swinging.kill();
    swinging = null;
    gsap.to(scene.swing, { rotation: 0, duration: 0.3, ease: 'power2.out', overwrite: true });
  };

  let active = -1;
  const setActive = (i: number) => {
    if (i === active) return;
    active = i;
    steps.forEach((s, n) => s.classList.toggle('is-active', n === i));
    links.forEach((b, n) => (n === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
  };

  const update = () => {
    const t = tl.time();
    setActive(gsap.utils.clamp(0, 3, Math.round(t) - 1));
    fills.forEach((el, i) => {
      const p = gsap.utils.clamp(0, 1, t - i);
      if (el) el.style.strokeDasharray = `${p * 100} 100`;
    });
    bars.forEach((b, i) => b.classList.toggle('is-on', t >= i + 1));
    if (t >= 3.92) startSwing();
    else stopSwing();
  };
  tl.eventCallback('onUpdate', () => {
    scene.sync();
    update();
  });

  const center = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY + el.offsetHeight / 2;
  const view = () => (window.innerHeight + 80) / 2;

  st = ScrollTrigger.create({
    animation: tl,
    start: () => center(steps[0]) - view() - (center(steps[1]) - center(steps[0])),
    end: () => center(steps[3]) - view(),
    scrub: 0.6,
    snap: {
      snapTo: (v: number) => {
        const t = v * 4;
        if (t < 0.85) return v;
        return gsap.utils.clamp(1, 4, Math.round(t)) / 4;
      },
      duration: { min: 0.2, max: 0.6 },
      delay: 0.15,
      ease: 'power1.inOut',
      inertia: false,
    },
  });

  // Pause the idle swing when the section is off screen.
  ScrollTrigger.create({
    trigger: section,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => {
      onScreen = self.isActive;
      if (!swinging) return;
      if (onScreen) swinging.play();
      else swinging.pause();
    },
  });

  // Chain links jump to a stage.
  const go = (e: Event) => {
    const i = Number((e.currentTarget as HTMLElement).dataset.mkGo);
    if (!st) return;
    const top = st.start + ((st.end - st.start) * (i + 1)) / 4;
    window.scrollTo({ top, behavior: 'smooth' });
  };
  links.forEach((b) => b.addEventListener('click', go));
  if (chain) chain.hidden = false;

  // The finished keychain reacts when poked.
  const poke = (e: PointerEvent) => {
    if (tl.time() < 3.92) return;
    jelly(scene.squash, 0.8);
    sparks(e.clientX, e.clientY, 7);
    stopSwing();
    startSwing();
  };
  stage.addEventListener('pointerdown', poke);

  update();

  return () => {
    links.forEach((b) => b.removeEventListener('click', go));
    stage.removeEventListener('pointerdown', poke);
    swinging?.kill();
    swinging = null;
    if (chain) chain.hidden = true;
    steps.forEach((s) => s.classList.remove('is-active'));
    links.forEach((b) => b.removeAttribute('aria-current'));
    setTimeout(() => restorePoses(svg), 0);
  };
}

function initMobile(section: HTMLElement) {
  const svgs = Array.from(section.querySelectorAll<SVGSVGElement>('.mk-step__scene .mk-svg'));
  const swings: gsap.core.Timeline[] = [];

  svgs.forEach((svg) => {
    const k = Number(svg.dataset.stage);
    const scene = buildScene(svg);
    const { tl } = scene;
    const from = k === 0 ? 0 : `s${k - 1}`;
    const to = `s${k}`;
    const durations = [2.4, 3.4, 2.6, 2.8];

    let swing: gsap.core.Timeline | null = null;
    const finish = () => {
      if (k !== 3) return;
      swing = makeSwing(scene.swing);
      swings.push(swing);
      swing.play();
      ScrollTrigger.create({
        trigger: svg,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => (self.isActive ? swing?.play() : swing?.pause()),
      });
    };

    // Already scrolled past it on load? Show it finished.
    if (svg.getBoundingClientRect().top < window.innerHeight * 0.8) {
      tl.seek(to);
      scene.sync();
      finish();
      return;
    }
    tl.seek(from);
    scene.sync();
    ScrollTrigger.create({
      trigger: svg,
      start: 'top 80%',
      once: true,
      onEnter: () => {
        tl.tweenFromTo(from, to, { duration: durations[k], ease: 'none', onComplete: finish });
      },
    });
  });

  return () => {
    swings.forEach((s) => s.kill());
    setTimeout(() => svgs.forEach(restorePoses), 0);
  };
}

ready(() => {
  const section = document.getElementById('making');
  if (!section) return;
  const mm = gsap.matchMedia();
  mm.add({ desk: DESK, mob: MOB }, (ctx) => {
    const { desk, mob } = ctx.conditions as { desk: boolean; mob: boolean };
    if (desk) return initDesktop(section);
    if (mob) return initMobile(section);
  });
});
