/**
 * "What you can do": the tap demo.
 *
 * Pick a use -> the keychain pulls back, swings over and taps the top of the
 * phone (disc squash, waves pulse, ripple + sparks, phone bump) -> a
 * notification drops in and grows into that use's result screen.
 * Everything restarts cleanly if another use is picked mid-tap.
 */
import { gsap, ScrollTrigger, reduced, EASE, sparks, ripple, onWidthChange, touchFirst } from '../motion';
import { Draggable } from 'gsap/Draggable';

gsap.registerPlugin(Draggable);

const PIVOT_Y = 18 / 540; // ring top, as a fraction of the keychain's height
const DISC_Y = 376 / 540; // disc centre
const HIT_ROT = -32; // keychain lean at the moment of contact (disc leads right)

export function initUses(root: HTMLElement) {
  if (root.dataset.usesReady) return;
  root.dataset.usesReady = '1';

  const q = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const stage = q('[data-stage]');
  const body = q('[data-phone-body]');
  const contact = q('[data-contact]');
  const kc = q('[data-kc]');
  const swing = kc.querySelector<SVGGElement>('.kc__swing')!;
  const disc = kc.querySelector<SVGGElement>('.kc__disc')!;
  const discShape = disc.querySelectorAll('circle')[3];
  const waves = Array.from(kc.querySelectorAll<SVGPathElement>('.kc__waves path'));
  const idle = q('[data-idle]');
  const banner = q('[data-banner]');
  const bannerIcon = q('[data-banner-icon]');
  const bannerApp = q('[data-banner-app]');
  const bannerTitle = q('[data-banner-title]');
  const replay = q<HTMLButtonElement>('[data-replay]');
  const hint = q('[data-hint]');
  const info = {
    label: q('[data-info-label]'),
    short: q('[data-info-short]'),
    need: q('[data-info-need]'),
    sr: q('[data-info-sr]'),
  };
  const radios = Array.from(root.querySelectorAll<HTMLInputElement>('input[name="uses-pick"]'));

  // Phones show each group as its own swipeable row: keep the chosen chip in view.
  const rows = Array.from(root.querySelectorAll<HTMLElement>('.uses-opts'));
  const swipeHint = q('[data-swipe]');
  rows.forEach((row) =>
    row.addEventListener('scroll', () => swipeHint.toggleAttribute('data-done', rows.some((x) => x.scrollLeft > 24)), { passive: true }),
  );
  radios.forEach((r) =>
    r.addEventListener('change', () => {
      const chip = r.closest<HTMLElement>('.uses-opt');
      const rail = chip?.closest<HTMLElement>('.uses-opts');
      if (!chip || !rail || rail.scrollWidth <= rail.clientWidth + 4) return;
      const c = chip.getBoundingClientRect();
      const b = rail.getBoundingClientRect();
      rail.scrollTo({
        left: rail.scrollLeft + c.left - b.left - (b.width - c.width) / 2,
        behavior: reduced ? 'auto' : 'smooth',
      });
    }),
  );
  const screens = new Map<string, HTMLElement>();
  root.querySelectorAll<HTMLElement>('[data-screen]').forEach((el) => screens.set(el.dataset.screen!, el));

  const current = () => radios.find((r) => r.checked)?.value ?? radios[0].value;
  let shown: HTMLElement | null = screens.get(current()) ?? null;
  let tl: gsap.core.Timeline | null = null;
  let interacted = false;
  let live = false;

  replay.hidden = false;

  /* ---------- details text ---------- */
  function updateInfo(id: string) {
    const r = radios.find((x) => x.value === id);
    if (!r) return;
    const d = r.dataset;
    info.label.textContent = d.label ?? '';
    info.short.textContent = d.short ?? '';
    info.need.textContent = d.need ?? '';
    info.sr.textContent = `The phone shows ${d.app}: ${d.title}. ${d.line}.`;
  }

  function setBanner(id: string) {
    const r = radios.find((x) => x.value === id)!;
    bannerApp.textContent = r.dataset.app ?? '';
    bannerTitle.textContent = r.dataset.title ?? '';
    const icon = root.querySelector(`[data-icon="${id}"] svg`);
    bannerIcon.replaceChildren(icon ? icon.cloneNode(true) : '');
  }

  /* ---------- reduced motion: a quiet swap ---------- */
  if (reduced) {
    const swap = (id: string) => {
      updateInfo(id);
      const next = screens.get(id)!;
      screens.forEach((el) => (el.hidden = el !== next));
      gsap.fromTo(next, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'none' });
      shown = next;
    };
    radios.forEach((r) => r.addEventListener('change', () => swap(r.value)));
    replay.addEventListener('click', () => swap(current()));
    kc.addEventListener('click', () => swap(current()));
    kc.style.cursor = 'pointer';
    return;
  }

  /* ---------- idle sway (paused off screen and during a tap) ---------- */
  gsap.set(swing, { svgOrigin: '150 18' });
  const sway = gsap.to(swing, {
    keyframes: { rotation: [0, 4, 0, -4, 0], ease: 'sine.inOut' },
    duration: 3.2,
    ease: 'none',
    repeat: -1,
    paused: true,
  });
  const busy = () => !!tl?.isActive() || kc.classList.contains('is-grabbed');
  const resumeSway = () => {
    if (live && !busy()) sway.restart();
  };
  const stopSway = () => {
    sway.pause();
    gsap.to(swing, { rotation: 0, duration: 0.18, overwrite: true });
  };

  /* Start on the "ready" screen so the first tap has something to reveal. */
  screens.forEach((el) => (el.hidden = true));
  shown = null;
  idle.hidden = false;
  hint.hidden = false;

  /* ---------- geometry: where the keychain must go to touch the phone ---------- */
  function contactPoint() {
    const sr = stage.getBoundingClientRect();
    const cr = contact.getBoundingClientRect();
    return {
      x: cr.left + cr.width / 2 - sr.left - stage.clientLeft,
      y: cr.top + cr.height / 2 - sr.top - stage.clientTop,
    };
  }
  function hitPose(rot = HIT_ROT) {
    const w = kc.offsetWidth;
    const h = kc.offsetHeight;
    const px = kc.offsetLeft + w / 2;
    const py = kc.offsetTop + h * PIVOT_Y;
    const d = h * (DISC_Y - PIVOT_Y); // pivot -> disc centre
    const a = (rot * Math.PI) / 180;
    const discX = px - d * Math.sin(a);
    const discY = py + d * Math.cos(a);
    const c = contactPoint();
    return { x: c.x - discX, y: c.y - discY, rotation: rot };
  }

  /* ---------- contact effects ---------- */
  function hitFx() {
    const r = contact.getBoundingClientRect();
    const size = Math.max(120, stage.offsetWidth * 0.34);
    ripple(contact, { color: 'var(--blue)', rings: 3, size });
    sparks(r.left + r.width / 2, r.top + r.height / 2, 9);
  }

  function bitsIn(el: HTMLElement) {
    const t = gsap.timeline();
    const bits = el.querySelectorAll('[data-bit]');
    t.from(bits, { y: 10, scale: 0.85, opacity: 0, duration: 0.42, ease: EASE.pop, stagger: 0.045, transformOrigin: '50% 100%' });
    const stars = el.querySelectorAll('[data-star]');
    if (stars.length) {
      t.fromTo(stars, { scale: 0 }, { scale: 1, duration: 0.4, ease: 'back.out(3)', stagger: 0.09 }, 0.15);
    }
    return t;
  }

  /* ---------- the tap ---------- */
  function play(id: string, opts: { fromDrag?: boolean } = {}) {
    const next = screens.get(id);
    if (!next) return;
    updateInfo(id);
    tl?.kill();
    gsap.killTweensOf([kc, disc, body, banner, ...waves]);
    stopSway();

    // Tidy any half-finished state from an interrupted tap.
    const prev = shown;
    screens.forEach((el) => {
      if (el !== prev) {
        el.hidden = true;
        gsap.set(el, { clearProps: 'all' });
      }
    });
    gsap.set(disc, { scaleX: 1, scaleY: 1, transformOrigin: '50% 50%' });
    gsap.set(waves, { scale: 1, opacity: 1, transformOrigin: '0% 50%' });
    setBanner(id);
    banner.hidden = false;
    gsap.set(banner, { yPercent: -220, opacity: 1, scale: 1 });

    const pose = hitPose();
    const t = gsap.timeline({ onComplete: resumeSway });
    tl = t;

    // clear the screen
    if (prev) t.to(prev, { opacity: 0, scale: 0.94, duration: 0.16, ease: 'power2.in', onComplete: () => { prev.hidden = true; gsap.set(prev, { clearProps: 'all' }); } }, 0);
    if (!idle.hidden) t.to(idle, { opacity: 0, scale: 0.9, duration: 0.16, onComplete: () => { idle.hidden = true; } }, 0);

    // anticipation: pull back and wind up
    let hit = 0;
    if (!opts.fromDrag) {
      const w = kc.offsetWidth;
      t.to(kc, { x: -w * 0.1, y: w * 0.06, rotation: 13, duration: 0.24, ease: 'power2.out' }, 0);
      hit = 0.24;
    }
    // the swing in, accelerating into the phone
    const travel = opts.fromDrag ? 0.14 : 0.27;
    t.to(kc, { ...pose, duration: travel, ease: 'power3.in' }, hit);
    hit += travel;

    // contact
    t.call(hitFx, [], hit);
    t.to(disc, { scaleX: 1.16, scaleY: 0.84, duration: 0.07, ease: 'power2.out' }, hit)
      .to(disc, { scaleX: 1, scaleY: 1, duration: 0.65, ease: EASE.jelly }, hit + 0.07);
    t.to(waves, { scale: 1.35, opacity: 0.55, duration: 0.11, ease: 'power2.out', stagger: 0.06, yoyo: true, repeat: 1 }, hit);
    t.to(body, { y: 7, x: 3, rotation: 2.5, duration: 0.08, ease: 'power2.out' }, hit)
      .to(body, { y: 0, x: 0, rotation: 0, duration: 0.75, ease: 'elastic.out(1, 0.38)' }, hit + 0.08);

    // rebound home on the chain
    t.to(kc, { x: 0, y: 0, rotation: 0, duration: 1, ease: 'elastic.out(1, 0.5)' }, hit + 0.1);

    // notification drops in with overshoot...
    t.to(banner, { yPercent: 0, duration: 0.42, ease: EASE.pop }, hit + 0.1);
    // ...then grows into the result screen
    const grow = hit + 0.46;
    t.call(() => { next.hidden = false; shown = next; }, [], grow);
    t.fromTo(next, { opacity: 0, scaleX: 0.9, scaleY: 0.2, y: 4 }, { opacity: 1, scaleX: 1, scaleY: 1, y: 0, duration: 0.42, ease: EASE.bubble, immediateRender: false }, grow);
    t.to(banner, { opacity: 0, scale: 0.94, yPercent: -40, duration: 0.2, ease: 'power2.in', onComplete: () => { banner.hidden = true; } }, grow);
    t.add(bitsIn(next), grow + 0.12);
  }

  radios.forEach((r) =>
    r.addEventListener('change', () => {
      interacted = true;
      play(r.value);
    }),
  );
  replay.addEventListener('click', () => {
    interacted = true;
    play(current());
  });

  /* ---------- drag the keychain onto the phone ---------- */
  // Touch screens: no dragging. A draggable keychain swallows the swipe when
  // someone is only trying to scroll past. Tapping it (or any use) still plays the tap.
  if (touchFirst) {
    root.classList.add('is-touch');
    hint.textContent = 'tap me!';
    kc.addEventListener('click', () => {
      interacted = true;
      hint.hidden = true;
      play(current());
    });
  }
  let lastX = 0;
  if (!touchFirst) Draggable.create(kc, {
    type: 'x,y',
    zIndexBoost: false,
    minimumMovement: 4,
    onPress() {
      tl?.kill();
      gsap.killTweensOf(kc);
      kc.classList.add('is-grabbed');
      stopSway();
      lastX = this.x;
      // Keep it roughly inside the stage, but let the disc reach the phone's top edge.
      const w = kc.offsetWidth;
      const h = kc.offsetHeight;
      this.applyBounds({
        minX: -kc.offsetLeft - w * 0.3,
        maxX: stage.clientWidth - kc.offsetLeft - w * 0.7,
        minY: -kc.offsetTop - h * 0.6,
        maxY: stage.clientHeight - kc.offsetTop - h * 0.85,
      });
    },
    onDragStart() {
      stage.classList.add('is-dragging');
      interacted = true;
      hint.hidden = true;
    },
    onDrag() {
      const vx = this.x - lastX;
      lastX = this.x;
      gsap.to(kc, { rotation: gsap.utils.clamp(-35, 35, -vx * 2.4), duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
    },
    onRelease() {
      kc.classList.remove('is-grabbed');
      stage.classList.remove('is-dragging');
    },
    onDragEnd() {
      const dr = discShape.getBoundingClientRect();
      const cr = contact.getBoundingClientRect();
      const dist = Math.hypot(dr.left + dr.width / 2 - (cr.left + cr.width / 2), dr.top + dr.height / 2 - (cr.top + cr.height / 2));
      if (dist < Math.max(56, dr.width * 0.75)) {
        play(current(), { fromDrag: true });
      } else {
        gsap.to(kc, { x: 0, y: 0, rotation: 0, duration: 1.1, ease: 'elastic.out(1, 0.42)', onComplete: resumeSway });
      }
    },
    onClick() {
      interacted = true;
      play(current());
    },
  });

  /* ---------- on/off screen ---------- */
  ScrollTrigger.create({
    trigger: root,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => {
      live = self.isActive;
      root.classList.toggle('is-live', live);
      if (live) resumeSway();
      else sway.pause();
    },
  });

  /* ---------- first view: one tap so nobody misses the trick ---------- */
  ScrollTrigger.create({
    trigger: stage,
    start: 'top 70%',
    once: true,
    onEnter: () => {
      if (!interacted) gsap.delayedCall(0.35, () => !interacted && play(current()));
    },
  });

  // Keep the keychain at rest if the layout changes width (not on address-bar resizes).
  onWidthChange(() => {
    if (!busy()) gsap.set(kc, { x: 0, y: 0, rotation: 0 });
  });
}
