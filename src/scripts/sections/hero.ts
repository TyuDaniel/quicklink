/**
 * Hero motion: load choreography, keychain pendulum physics, soap bubbles.
 *
 * The markup is complete without this file. Everything here is enhancement:
 *   - one orchestrated intro timeline (skipped by the first interaction)
 *   - two spring-damped pendulums (swing from the ring + lagging disc sway)
 *     that react to pointer pushes, drag/flick, scroll velocity and taps
 *   - eight drifting soap bubbles that pop on hover / tap and respawn
 * Under prefers-reduced-motion the keychains hang still (CSS rest angles).
 */
import { gsap, reduced, ready, EASE, sparks, ripple, onWidthChange } from '../motion';

const DEG = 180 / Math.PI;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// Keychain geometry in its 300x540 viewBox
const PIVOT_Y = 18;
const DISC_Y = 376;
const HOLE_Y = 238;
const DISC_R = 128;

type Pend = {
  btn: HTMLButtonElement;
  swing: SVGGElement;
  disc: SVGGElement;
  face: SVGGElement | null;
  waves: SVGPathElement[];
  dir: number; // +1 front, -1 back: they react in opposite senses
  rest: number; // resting angle (rad), positive = bottom swings left
  k: number; // gravity stiffness  (omega0^2)
  c: number; // damping
  seed: number;
  th: number; // swing angle
  w: number; // swing angular velocity
  ph: number; // disc lag angle (relative)
  pw: number;
  q: number; // squash amount
  qv: number;
  grabbed: boolean;
  target: number;
  grabOffset: number;
  dragged: boolean;
  downX: number;
  downY: number;
};

export function initHero() {
  ready(() => {
    const hero = document.querySelector<HTMLElement>('[data-hero]');
    if (!hero) return;

    const panel = hero.querySelector<HTMLElement>('[data-hero-panel]')!;
    const hang = hero.querySelector<HTMLElement>('[data-hero-hang]')!;
    const peg = hero.querySelector<HTMLElement>('.hero-peg');
    const logo = hero.querySelector<HTMLElement>('[data-hero-logo]');
    const ring = hero.querySelector<HTMLElement>('[data-hero-ring]');
    const caps = Array.from(hero.querySelectorAll<HTMLElement>('[data-hero-cap]'));
    const inks = Array.from(hero.querySelectorAll<SVGElement>('[data-hero-ink]'));
    const lede = hero.querySelector<HTMLElement>('[data-hero-lede]');
    const ctas = Array.from(hero.querySelectorAll<HTMLElement>('[data-hero-ctas] > *'));
    const cue = hero.querySelector<HTMLElement>('[data-hero-cue]');
    const bubbleEls = Array.from(hero.querySelectorAll<HTMLElement>('[data-hero-bubble]'));
    const kcBtns = Array.from(hero.querySelectorAll<HTMLButtonElement>('[data-hero-kc]'));

    const pends: Pend[] = kcBtns.map((btn, i) => {
      const front = btn.dataset.heroKc === 'front';
      return {
        btn,
        swing: btn.querySelector<SVGGElement>('.kc__swing')!,
        disc: btn.querySelector<SVGGElement>('.kc__disc')!,
        face: btn.querySelector<SVGGElement>('.kc__face'),
        waves: Array.from(btn.querySelectorAll<SVGPathElement>('.kc__waves path')),
        dir: front ? 1 : -1,
        rest: (front ? -11 : 20) / DEG,
        k: front ? 21 : 17.5,
        c: front ? 1.25 : 1.05,
        seed: i * 2.7 + 0.6,
        th: (front ? -11 : 20) / DEG,
        w: 0,
        ph: 0,
        pw: 0,
        q: 0,
        qv: 0,
        grabbed: false,
        target: 0,
        grabOffset: 0,
        dragged: false,
        downX: 0,
        downY: 0,
      };
    });

    /* ------------------------------------------------------------------
       Taps (pointer, Enter, Space) work in every mode.
       ------------------------------------------------------------------ */
    const tap = (p: Pend) => {
      const r = p.disc.getBoundingClientRect();
      if (reduced) {
        // no travel: a quick fade on the printed face is the feedback
        if (p.face) gsap.fromTo(p.face, { opacity: 0.35 }, { opacity: 1, duration: 0.4, ease: 'power1.out' });
        return;
      }
      p.q = 0.15;
      p.qv = 0;
      p.w += (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random());
      p.pw += p.dir * 3;
      ripple(p.disc, { color: 'var(--blue)', size: Math.max(180, r.width * 1.6) });
      sparks(r.left + r.width / 2, r.top + r.height * 0.42, 9);
      if (p.waves.length) {
        gsap.fromTo(
          p.waves,
          { opacity: 0.15 },
          { opacity: 1, duration: 0.35, stagger: 0.09, ease: 'power2.out', overwrite: true },
        );
      }
    };

    pends.forEach((p) => {
      p.btn.addEventListener('click', (e) => {
        if (p.dragged) {
          e.preventDefault();
          return;
        }
        tap(p);
      });
    });

    if (reduced) {
      // Hang still at rest; bubbles stay put. Nothing else to run.
      return;
    }

    /* ------------------------------------------------------------------
       Pendulum simulation
       ------------------------------------------------------------------ */
    let scale = 1; // px per viewBox unit
    const measure = () => {
      scale = (kcBtns[0]?.offsetWidth || 300) / 300;
    };
    measure();

    let scrollV = 0; // smoothed scroll velocity, px/ms
    let t = 0;
    const STEP = 1 / 120;
    let acc = 0;

    const step = (p: Pend, dt: number) => {
      let a: number;
      if (p.grabbed) {
        a = -340 * (p.th - p.target) - 30 * p.w;
      } else {
        const breeze =
          0.42 * Math.sin(t * 0.83 + p.seed) + 0.22 * Math.sin(t * 2.1 + p.seed * 1.7) + 0.12 * Math.sin(t * 4.3 + p.seed * 0.4);
        a = -p.k * Math.sin(p.th - p.rest) - p.c * p.w + breeze + scrollV * 2.4 * p.dir;
      }
      p.w += a * dt;
      p.th += p.w * dt;
      if (p.th > 1.35 || p.th < -1.35) {
        p.th = clamp(p.th, -1.35, 1.35);
        p.w *= -0.35;
      }
      // the disc lags behind the swing (inertia), then catches up
      const pa = -95 * p.ph - 5.5 * p.pw - a * 0.5;
      p.pw += pa * dt;
      p.ph = clamp(p.ph + p.pw * dt, -0.7, 0.7);
      // squash-and-stretch spring
      const qa = -300 * p.q - 9 * p.qv;
      p.qv += qa * dt;
      p.q += p.qv * dt;
    };

    const render = (p: Pend) => {
      p.swing.style.transform = `rotate(${(p.th * DEG).toFixed(3)}deg)`;
      const off = DISC_Y - HOLE_Y;
      p.disc.style.transform =
        `rotate(${(p.ph * DEG).toFixed(3)}deg) translate(0px, ${off}px) ` +
        `scale(${(1 + p.q).toFixed(4)}, ${(1 - p.q).toFixed(4)}) translate(0px, ${-off}px)`;
      if (document.activeElement === p.btn) p.btn.style.setProperty('--focus-rot', `${(p.th * DEG).toFixed(2)}deg`);
    };

    const tick = (_time: number, deltaMs: number) => {
      acc += Math.min(deltaMs, 50) / 1000;
      while (acc >= STEP) {
        t += STEP;
        for (const p of pends) step(p, STEP);
        acc -= STEP;
      }
      scrollV *= 0.9;
      for (const p of pends) render(p);
    };

    /* ------------------------------------------------------------------
       Geometry helpers (screen space)
       ------------------------------------------------------------------ */
    const pivot = () => {
      const r = hang.getBoundingClientRect();
      return { x: r.left, y: r.top };
    };
    const discCentre = (p: Pend, pv = pivot()) => {
      const L = (DISC_Y - PIVOT_Y) * scale;
      return { x: pv.x - L * Math.sin(p.th), y: pv.y + L * Math.cos(p.th) };
    };
    const angleTo = (x: number, y: number, pv: { x: number; y: number }) => Math.atan2(-(x - pv.x), Math.max(y - pv.y, 1));

    /* ------------------------------------------------------------------
       Drag / flick (mouse, pen and touch)
       ------------------------------------------------------------------ */
    pends.forEach((p) => {
      p.btn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        const pv = pivot();
        p.grabbed = true;
        p.dragged = false;
        p.downX = e.clientX;
        p.downY = e.clientY;
        p.grabOffset = p.th - angleTo(e.clientX, e.clientY, pv);
        p.target = p.th;
        p.btn.setPointerCapture(e.pointerId);
        document.documentElement.classList.add('hero-grabbing');
      });
      p.btn.addEventListener('pointermove', (e) => {
        if (!p.grabbed) return;
        if (!p.dragged && Math.hypot(e.clientX - p.downX, e.clientY - p.downY) > 6) p.dragged = true;
        p.target = clamp(angleTo(e.clientX, e.clientY, pivot()) + p.grabOffset, -1.3, 1.3);
      });
      const release = () => {
        if (!p.grabbed) return;
        p.grabbed = false;
        p.w = clamp(p.w, -11, 11);
        document.documentElement.classList.remove('hero-grabbing');
        // let the click handler see `dragged`, then clear it
        setTimeout(() => (p.dragged = false), 0);
      };
      p.btn.addEventListener('pointerup', release);
      p.btn.addEventListener('pointercancel', release);
      p.btn.addEventListener('lostpointercapture', release);

      p.btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          p.w += e.key === 'ArrowLeft' ? 2 : -2;
        }
      });
      p.btn.addEventListener('blur', () => p.btn.style.removeProperty('--focus-rot'));
    });

    /* ------------------------------------------------------------------
       Pointer push: sweeping the cursor across a disc shoves it
       ------------------------------------------------------------------ */
    let lastX = 0;
    let lastY = 0;
    let lastT = 0;
    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const dt = Math.max(now - lastT, 8);
      const fresh = now - lastT < 120;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = now;
      if (!fresh) return;
      const speed = Math.min(Math.hypot(dx, dy) / dt, 2.2); // px per ms
      const pv = pivot();
      const reach = DISC_R * scale * 1.2;
      for (const p of pends) {
        if (p.grabbed) continue;
        const c = discCentre(p, pv);
        const d = Math.hypot(e.clientX - c.x, e.clientY - c.y);
        if (d > reach) continue;
        const fall = 1 - d / reach;
        p.w = clamp(p.w - dx * speed * 0.011 * fall, -9, 9);
        p.pw -= dx * speed * 0.03 * fall;
      }
    });

    /* ------------------------------------------------------------------
       Scroll velocity nudges them (they splay apart, then swing back)
       ------------------------------------------------------------------ */
    let sy = window.scrollY;
    let st = performance.now();
    window.addEventListener(
      'scroll',
      () => {
        const now = performance.now();
        const v = (window.scrollY - sy) / Math.max(now - st, 8);
        sy = window.scrollY;
        st = now;
        scrollV = clamp(scrollV * 0.5 + v * 0.5, -3, 3);
      },
      { passive: true },
    );

    /* ------------------------------------------------------------------
       Soap bubbles
       ------------------------------------------------------------------ */
    type Bub = { el: HTMLElement; rise?: gsap.core.Tween; sway?: gsap.core.Tween; popped: boolean };
    const bubs: Bub[] = bubbleEls.map((el) => ({ el, popped: false }));

    const launch = (b: Bub, scatter: boolean) => {
      b.rise?.kill();
      b.sway?.kill();
      const h = hero.offsetHeight;
      const top = b.el.offsetTop;
      const size = b.el.offsetWidth;
      const dur = gsap.utils.random(13, 22) * (0.75 + size / 120);
      b.rise = gsap.fromTo(b.el, { y: h - top + 40 }, { y: -top - size - 40, duration: dur, ease: 'none', repeat: -1 });
      if (scatter) b.rise.progress(Math.random());
      b.sway = gsap.fromTo(
        b.el,
        { x: -gsap.utils.random(6, 22) },
        { x: gsap.utils.random(6, 22), duration: gsap.utils.random(2.2, 4), ease: 'sine.inOut', repeat: -1, yoyo: true },
      );
      if (!running) {
        b.rise.pause();
        b.sway.pause();
      }
    };

    const pop = (b: Bub) => {
      if (b.popped) return;
      b.popped = true;
      const r = b.el.getBoundingClientRect();
      sparks(r.left + r.width / 2, r.top + r.height / 2, Math.round(5 + r.width / 12), 'var(--white)');
      gsap.to(b.el, { scale: 1.6, opacity: 0, duration: 0.16, ease: 'power2.out', overwrite: 'auto' });
      gsap.delayedCall(gsap.utils.random(2.5, 5.5), () => {
        gsap.set(b.el, { scale: 1, opacity: 1 });
        b.rise?.restart();
        b.popped = false;
      });
    };

    const hitBubbles = (x: number, y: number) => {
      for (const b of bubs) {
        if (b.popped) continue;
        const r = b.el.getBoundingClientRect();
        const rad = r.width / 2 + 4;
        if (Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) < rad) pop(b);
      }
    };
    let hitQueued = false;
    let hx = 0;
    let hy = 0;
    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      hx = e.clientX;
      hy = e.clientY;
      if (hitQueued) return;
      hitQueued = true;
      requestAnimationFrame(() => {
        hitQueued = false;
        hitBubbles(hx, hy);
      });
    });
    hero.addEventListener('pointerdown', (e) => hitBubbles(e.clientX, e.clientY));

    /* ------------------------------------------------------------------
       Run only while the hero is on screen
       ------------------------------------------------------------------ */
    let running = false;
    const setRunning = (on: boolean) => {
      if (on === running) return;
      running = on;
      if (on) {
        acc = 0;
        gsap.ticker.add(tick);
        bubs.forEach((b) => {
          b.rise?.resume();
          b.sway?.resume();
        });
      } else {
        gsap.ticker.remove(tick);
        bubs.forEach((b) => {
          b.rise?.pause();
          b.sway?.pause();
        });
      }
    };
    new IntersectionObserver(([entry]) => setRunning(entry.isIntersecting), { threshold: 0 }).observe(hero);
    setRunning(true);

    bubs.forEach((b) => launch(b, true));

    // Width changes only: the phone address bar resizes the window on every scroll.
    onWidthChange(() => {
      measure();
      bubs.forEach((b) => launch(b, true));
    });

    /* ------------------------------------------------------------------
       Load choreography (~1.6s). Any interaction skips to the end.
       ------------------------------------------------------------------ */
    const dropBtns = pends.map((p) => p.btn);
    const intro = gsap.timeline({ defaults: { ease: EASE.pop } });

    intro.from(panel, { scale: 0.88, y: 50, duration: 0.6, transformOrigin: '50% 70%', clearProps: 'transform' }, 0);
    intro.from(panel, { opacity: 0, duration: 0.2, ease: 'power1.out' }, 0);

    // logo: stamped on like a sticker. It drops in stretched and tilted,
    // squashes on landing, throws a white flash ring, then jellies upright.
    if (logo) {
      const at = 0.12;
      const land = at + 0.3;
      intro
        .fromTo(
          logo,
          { yPercent: -85, rotation: -13, scaleX: 0.8, scaleY: 1.28, transformOrigin: '50% 88%' },
          { yPercent: 0, rotation: 3, duration: 0.3, ease: 'power2.in', immediateRender: true },
          at,
        )
        .from(logo, { opacity: 0, duration: 0.12, ease: 'none' }, at)
        .to(logo, { scaleX: 1.16, scaleY: 0.78, duration: 0.07, ease: 'power1.out' }, land)
        .to(logo, { scaleX: 1, scaleY: 1, rotation: 0, duration: 0.75, ease: EASE.jelly, clearProps: 'transform' }, land + 0.07);
      if (ring) {
        intro.fromTo(
          ring,
          { scale: 0.35, opacity: 0.95 },
          { scale: 1.15, opacity: 0, duration: 0.55, ease: 'expo.out', clearProps: 'transform' },
          land,
        );
      }
    }

    // the peg pops, then both keychains drop onto it and start swinging
    if (peg) intro.from(peg, { scale: 0, duration: 0.4 }, 0.4);
    const h = hero.getBoundingClientRect();
    const dropFrom = -(hang.getBoundingClientRect().top - h.top + (kcBtns[0]?.offsetHeight || 400) + 40);
    dropBtns.forEach((btn, i) => {
      const p = pends[i];
      intro.from(
        btn,
        {
          y: dropFrom,
          duration: 0.5,
          ease: 'power3.in',
          onComplete: () => {
            p.w += p.dir * -1.4;
            p.pw += p.dir * 3.2;
            p.q = 0.08;
          },
        },
        0.45 + (p.dir < 0 ? 0 : 0.09),
      );
    });

    // marker captions and doodles ink in
    intro.from(caps, { scale: 0.6, rotation: -8, opacity: 0, duration: 0.55, stagger: 0.13 }, 0.72);
    inks.forEach((svg, i) => {
      const paths = Array.from(svg.querySelectorAll('path'));
      intro.from(paths, { drawSVG: '0%', duration: 0.5, ease: 'power2.inOut', stagger: 0.07 }, 0.82 + i * 0.12);
    });
    const zapFill = hero.querySelector('.hero-zap path');
    if (zapFill) intro.from(zapFill, { fillOpacity: 0, duration: 0.25, ease: 'power1.out' }, 1.25);

    if (lede) intro.from(lede, { y: 18, opacity: 0, duration: 0.5, ease: EASE.out }, 1.0);
    intro.from(ctas, { scale: 0.6, y: 22, opacity: 0, duration: 0.5, stagger: 0.09 }, 1.15);
    if (cue) intro.from(cue, { scale: 0, duration: 0.45 }, 1.35);
    intro.from(bubbleEls, { opacity: 0, duration: 0.6, ease: 'power1.out', stagger: 0.05 }, 0.5);

    const skip = () => {
      if (intro.progress() < 1) intro.progress(1);
      ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => window.removeEventListener(ev, skip, true));
    };
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) =>
      window.addEventListener(ev, skip, { capture: true, passive: true }),
    );
    intro.eventCallback('onComplete', skip);
  });
}
