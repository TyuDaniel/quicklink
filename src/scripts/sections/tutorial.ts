/**
 * Tutorial section: the drawn phone that walks through reprogramming.
 *
 * Rules this file keeps:
 *  - The CSS state of every screen is its FINISHED state. Step animations use
 *    from()/fromTo(), so killing one with progress(1) always lands on a
 *    complete, correct drawing.
 *  - Only one screen is ever visible. Interrupting a swap cuts straight to
 *    the new screen.
 *  - Reduced motion: screens swap with a quick fade and show finished state.
 */
import { gsap, ScrollTrigger, reduced, ready, EASE, jelly, sparks, ripple } from '../motion';
import { TextPlugin } from 'gsap/TextPlugin';

gsap.registerPlugin(TextPlugin);

type Builder = (scr: HTMLElement) => gsap.core.Timeline;

/** Seconds each step stays up during "Play all". */
const DWELL = [3, 3, 3, 3.4, 3.8, 3.2];

export function initTutorial() {
  ready(() => {
    const root = document.querySelector<HTMLElement>('#tutorial');
    if (!root || root.dataset.tutInit) return;
    root.dataset.tutInit = '1';
    initGuide(root);

    const $ = <T extends Element = HTMLElement>(sel: string, el: ParentNode = root) => el.querySelector<T>(sel)!;
    const $$ = <T extends Element = HTMLElement>(sel: string, el: ParentNode = root) =>
      Array.from(el.querySelectorAll<T>(sel));

    const player = $('[data-tut]');
    const stage = $('[data-tut-stage]');
    const phone = $('[data-tut-phone]');
    const kc = $('[data-tut-kc]');
    const screens = $$('[data-scr]');
    const items = $$('[data-step]');
    const stepBtns = $$<HTMLButtonElement>('[data-step-btn]');
    const nows = $$('[data-now]');
    const prevBtn = $<HTMLButtonElement>('[data-tut-prev]');
    const nextBtn = $<HTMLButtonElement>('[data-tut-next]');
    const nextLbl = $('[data-tut-next-lbl]');
    const playBtn = $<HTMLButtonElement>('[data-tut-play]');
    const playLbl = $('[data-tut-play-lbl]');
    const live = $('[data-tut-live]');
    const N = screens.length;
    const titles = items.map((li) => $('.tut-step__title', li).textContent?.trim() ?? '');

    let cur = 0; // the step the visitor asked for
    let shown = 0; // the screen currently on display
    let trans: gsap.core.Timeline | null = null;
    let anim: gsap.core.Timeline | null = null;
    let kcTween: gsap.core.Tween | null = null;
    let auto: gsap.core.Tween | null = null;
    let playing = false;

    /* ------------------------------------------------------------------
       Small helpers used by the step animations
       ------------------------------------------------------------------ */
    const centre = (el: Element) => {
      const r = el.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2] as const;
    };
    const burst = (el: Element, n = 7) => {
      const [x, y] = centre(el);
      sparks(x, y, n);
    };

    /** The yellow fingertip: arrives, presses, lifts. Returns press time. */
    function tap(tl: gsap.core.Timeline, scr: HTMLElement, at: number) {
      const dot = $('[data-tap]', scr);
      tl.fromTo(dot, { opacity: 0, scale: 1.8 }, { opacity: 1, scale: 1, duration: 0.22, ease: 'power2.out' }, at)
        .to(dot, { scale: 0.72, duration: 0.08, ease: 'power2.in' }, at + 0.22)
        .to(dot, { opacity: 0, scale: 1.4, duration: 0.35, ease: 'power2.out' }, at + 0.34);
      return at + 0.28;
    }

    /** Keychain rest pose (visible, hanging behind the top of the phone). */
    const KC_REST = { autoAlpha: 1, scale: 1, xPercent: 0, yPercent: 0, rotation: 14 };
    const KC_AWAY = { xPercent: 70, yPercent: -110, rotation: 45 };
    gsap.set(kc, { ...KC_REST, autoAlpha: 0, transformOrigin: '50% 10%' });

    /* ------------------------------------------------------------------
       One builder per screen. Each returns a fresh timeline.
       ------------------------------------------------------------------ */
    const builders: Builder[] = [
      // 1. Get the app: grid pops, sheet slides up, "Get" pressed, tile drops in
      (scr) => {
        const tl = gsap.timeline();
        const app = $('[data-s1-app]', scr);
        const get = $('[data-s1-get]', scr);
        tl.from($$('.s1-blob', scr), { scale: 0, opacity: 0, duration: 0.45, ease: EASE.pop, stagger: 0.035 }, 0)
          .from($('[data-s1-sheet]', scr), { yPercent: 160, duration: 0.55, ease: EASE.bubble }, 0.2);
        const press = tap(tl, scr, 0.8);
        tl.call(() => (jelly(get, 1.4), burst(get, 6)), [], press)
          .from(app, { yPercent: -330, scaleY: 1.25, scaleX: 0.85, opacity: 0, duration: 0.42, ease: 'power2.in' }, press + 0.2)
          .fromTo(
            app,
            { scaleX: 1.28, scaleY: 0.7, transformOrigin: '50% 100%' },
            { scaleX: 1, scaleY: 1, duration: 0.8, ease: EASE.jelly, immediateRender: false },
            press + 0.62,
          )
          .call(() => burst(app, 8), [], press + 0.62);
        return tl;
      },

      // 2. Tap "Write": button presses down, "Add a record" stretches open
      (scr) => {
        const tl = gsap.timeline();
        const write = $('[data-s2-write]', scr);
        const add = $('[data-s2-add]', scr);
        tl.from(write, { scale: 0.7, opacity: 0, duration: 0.5, ease: EASE.pop }, 0)
          .from($$('.scr-row, .scr-bar', scr), { opacity: 0, y: 12, duration: 0.3, stagger: 0.06 }, 0.1);
        const press = tap(tl, scr, 0.55);
        tl.fromTo(write, { y: 0 }, { y: 5, duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.inOut' }, press)
          .call(() => jelly(write, 1.2), [], press + 0.1)
          .from(add, { scaleY: 0, scaleX: 0.9, opacity: 0, duration: 0.75, ease: EASE.jelly }, press + 0.25)
          .from($$('.scr-row', scr), { y: '-=6', duration: 0.5, ease: EASE.pop, stagger: 0.04 }, press + 0.25);
        return tl;
      },

      // 3. Pick what it does: options pop in, URL gets picked
      (scr) => {
        const tl = gsap.timeline();
        const pick = $('[data-s3-pick]', scr);
        tl.set(pick, { attr: { 'data-off': '1' } }, 0)
          .from($('.scr-label', scr), { opacity: 0, y: -8, duration: 0.3 }, 0)
          .from($$('.s3-opt', scr), { scale: 0.6, opacity: 0, rotation: -5, duration: 0.5, ease: EASE.pop, stagger: 0.09 }, 0.05);
        const press = tap(tl, scr, 0.75);
        tl.set(pick, { attr: { 'data-off': '0' } }, press)
          .call(() => jelly(pick, 1.3), [], press)
          .from($('[data-s3-tick]', scr), { scale: 0, rotation: -120, duration: 0.55, ease: EASE.pop }, press + 0.1)
          .call(() => burst($('[data-s3-tick]', scr), 6), [], press + 0.2);
        return tl;
      },

      // 4. Type it in: keyboard slides up, link types itself, OK pressed
      (scr) => {
        const tl = gsap.timeline();
        const text = $('[data-s4-text]', scr);
        const ok = $('[data-s4-ok]', scr);
        const keys = $$('.s4-keys i', scr);
        const full = text.textContent ?? '';
        const perChar = 0.07;
        tl.from($('.s4-field', scr), { scaleX: 0.7, opacity: 0, duration: 0.5, ease: EASE.pop }, 0)
          .from($('[data-s4-keys]', scr), { yPercent: 110, duration: 0.5, ease: EASE.bubble }, 0.05)
          .from(ok, { scale: 0, duration: 0.4, ease: EASE.pop }, 0.2)
          .from(text, { text: '', duration: full.length * perChar, ease: 'none' }, 0.5);
        for (let k = 0; k < full.length; k++) {
          const key = keys[(k * 7 + 3) % (keys.length - 1)];
          tl.fromTo(key, { y: 0, scale: 1 }, { y: 2, scale: 0.82, duration: 0.05, yoyo: true, repeat: 1, ease: 'none' }, 0.5 + k * perChar);
        }
        const press = tap(tl, scr, 0.55 + full.length * perChar + 0.15);
        tl.call(() => (jelly(ok, 1.5), burst(ok, 6)), [], press);
        return tl;
      },

      // 5. Write to the keychain: it swings in behind the phone, the contactless symbol pulses, tick pops
      (scr) => {
        const tl = gsap.timeline();
        const ready = $('[data-s5-ready]', scr);
        const done = $('[data-s5-done]', scr);
        const waves = $('[data-s5-waves]', scr);
        const tick = $('[data-s5-tick]', scr);
        const kcWaves = $$('.kc__waves path', kc);
        tl.set(ready, { opacity: 1 }, 0)
          .set(done, { opacity: 0 }, 0)
          .from($('.s5-target', scr), { scale: 0.5, opacity: 0, duration: 0.5, ease: EASE.pop }, 0)
          .set(waves, { opacity: 1 }, 0)
          .to(kc, { autoAlpha: 1, scale: 1, ...KC_AWAY, duration: 0.25, ease: 'power2.out' }, 0.1)
          .to(kc, { xPercent: 0, yPercent: 0, rotation: 14, duration: 1, ease: 'elastic.out(1, 0.5)' }, 0.35)
          .fromTo(
            waves.querySelectorAll('path'),
            { opacity: 0.15 },
            { opacity: 1, duration: 0.2, stagger: 0.1, repeat: 2, yoyo: true, ease: 'power1.inOut' },
            0.75,
          )
          .fromTo(kcWaves, { opacity: 0.3 }, { opacity: 1, duration: 0.2, stagger: 0.1, repeat: 2, yoyo: true }, 0.75)
          .call(() => ripple($('.kc__disc', kc), { color: 'var(--blue)', rings: 2, size: 150 }), [], 0.85)
          .to(waves, { opacity: 0.25, duration: 0.3 }, 1.95)
          .set(ready, { opacity: 0 }, 1.95)
          .fromTo(done, { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.5, ease: EASE.pop }, 1.95)
          .from(tick, { scale: 0, rotation: -60, transformOrigin: '50% 50%', duration: 0.6, ease: EASE.pop }, 1.95)
          .call(() => burst(tick, 10), [], 2.05)
          .fromTo(kc, { y: 0 }, { y: -10, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.out' }, 2);
        return tl;
      },

      // 6. Test it: keychain taps again, notification banner drops in
      (scr) => {
        const tl = gsap.timeline();
        const banner = $('[data-s6-banner]', scr);
        tl.from($$('.s6-blob', scr), { scale: 0.4, opacity: 0, duration: 0.4, ease: EASE.pop, stagger: 0.025 }, 0)
          .from(banner, { yPercent: -260, scaleY: 1.2, duration: 0.6, ease: EASE.bubble }, 0.95)
          .to(kc, { autoAlpha: 1, scale: 1, xPercent: 30, yPercent: -55, rotation: 34, duration: 0.35, ease: 'power2.out' }, 0.1)
          .to(kc, { xPercent: 0, yPercent: 0, rotation: 14, duration: 0.3, ease: 'power3.in' }, 0.5)
          .fromTo(kc, { y: 0 }, { y: -6, duration: 0.12, yoyo: true, repeat: 1 }, 0.8)
          .call(
            () => {
              jelly(phone, 0.6);
              ripple($('.kc__disc', kc), { color: 'var(--blue)', rings: 2, size: 150 });
            },
            [],
            0.8,
          )
          .call(() => burst($('.s6-banner__ico', banner), 7), [], 1.4);
        return tl;
      },
    ];

    /* ------------------------------------------------------------------
       Keychain: comes in for steps 5 and 6, leaves otherwise
       ------------------------------------------------------------------ */
    const kcVisible = () => kc.style.visibility !== 'hidden' && Number(gsap.getProperty(kc, 'opacity')) > 0.01;
    function kcFor(i: number) {
      kcTween?.kill();
      if (reduced) {
        gsap.set(kc, i >= 4 ? KC_REST : { autoAlpha: 0 });
        return;
      }
      if (i < 4) {
        if (kcVisible())
          kcTween = gsap.to(kc, { autoAlpha: 0, ...KC_AWAY, scale: 0.8, duration: 0.35, ease: 'power2.in' });
      } else if (!kcVisible()) {
        gsap.set(kc, { ...KC_AWAY, autoAlpha: 0, scale: 0.6 });
      }
    }

    /* ------------------------------------------------------------------
       Screen switching
       ------------------------------------------------------------------ */
    function hideScreen(s: HTMLElement) {
      s.hidden = true;
      gsap.set(s, { clearProps: 'transform,opacity' });
    }

    function finishAnim() {
      if (anim) {
        anim.progress(1, true).kill();
        anim = null;
      }
    }

    function playStep(i: number, delay = 0) {
      if (reduced) return;
      anim = builders[i](screens[i]);
      if (delay) anim.delay(delay);
    }

    function show(i: number, opts: { user?: boolean } = {}) {
      const { user = true } = opts;
      i = Math.max(0, Math.min(N - 1, i));
      if (user) stopAuto();
      const from = shown;
      const interrupted = !!trans && trans.isActive();
      cur = i;
      updateUI(i);
      finishAnim();
      trans?.kill();
      trans = null;
      kcFor(i);

      const target = screens[i];

      if (reduced) {
        screens.forEach((s, k) => k !== i && hideScreen(s));
        if (target.hidden) {
          target.hidden = false;
          gsap.fromTo(target, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power1.out' });
        }
        shown = i;
        return;
      }

      // Same screen, nothing mid-flight: give it a squeeze and replay.
      if (from === i && !interrupted) {
        jelly(target, 0.8);
        playStep(i);
        return;
      }

      trans = gsap.timeline();
      if (interrupted) {
        // Cut: never leave two screens up.
        screens.forEach((s, k) => k !== i && hideScreen(s));
      } else {
        trans.to(screens[from], {
          scaleY: 0.12,
          scaleX: 1.22,
          opacity: 0,
          transformOrigin: '50% 100%',
          duration: 0.2,
          ease: 'power2.in',
        });
        trans.call(() => hideScreen(screens[from]));
      }
      trans.call(() => {
        playStep(i, 0.12); // builds first, so start states are in place before it shows
        target.hidden = false;
        shown = i;
      });
      trans.fromTo(
        target,
        { scaleX: 0.62, scaleY: 1.3, transformOrigin: '50% 85%' },
        { scaleX: 1, scaleY: 1, duration: 0.75, ease: EASE.jelly },
      );
      // Opacity lands fast; the scale keeps wobbling like rubber.
      trans.fromTo(target, { opacity: 0 }, { opacity: 1, duration: 0.15, ease: 'none' }, '<');
    }

    function updateUI(i: number) {
      items.forEach((li, k) => li.toggleAttribute('data-on', k === i));
      stepBtns.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
      nows.forEach((n, k) => n.toggleAttribute('data-on', k === i));
      prevBtn.setAttribute('aria-disabled', String(i === 0));
      nextLbl.textContent = i === N - 1 ? 'Start again' : 'Next';
      live.textContent = `Step ${i + 1} of ${N}: ${titles[i]}`;

      if (!reduced) {
        jelly($('.tut-step__n', items[i]), 1.4);
        const now = nows[i];
        if (now && now.offsetParent !== null)
          gsap.from(now, { y: 10, opacity: 0, duration: 0.45, ease: EASE.pop, overwrite: true });
      }
    }

    /* ------------------------------------------------------------------
       Play all
       ------------------------------------------------------------------ */
    function setPlaying(on: boolean) {
      playing = on;
      playBtn.setAttribute('aria-pressed', String(on));
      playLbl.textContent = on ? 'Stop' : 'Play all';
    }
    function stopAuto() {
      auto?.kill();
      auto = null;
      if (playing) setPlaying(false);
    }
    function schedule() {
      auto = gsap.delayedCall(DWELL[cur] ?? 3, () => {
        if (cur >= N - 1) return stopAuto();
        show(cur + 1, { user: false });
        schedule();
      });
    }
    function startAuto() {
      setPlaying(true);
      show(cur >= N - 1 ? 0 : cur, { user: false });
      schedule();
    }

    /* ------------------------------------------------------------------
       Wiring
       ------------------------------------------------------------------ */
    const compact = window.matchMedia('(max-width: 759px)');
    const nowCard = $('.tut-now');
    /** Phones: keep the drawn phone and the active step text on screen together. */
    function bringPhoneIntoView() {
      if (!compact.matches) return;
      const top = stage.getBoundingClientRect().top;
      const bottom = nowCard.getBoundingClientRect().bottom;
      const navH = 88;
      if (top >= navH - 4 && bottom <= window.innerHeight) return;
      const fits = bottom - top <= window.innerHeight - navH - 8;
      const y = fits ? top - navH : bottom - window.innerHeight + 12;
      window.scrollTo({ top: window.scrollY + y, behavior: reduced ? 'auto' : 'smooth' });
    }

    stepBtns.forEach((b, k) =>
      b.addEventListener('click', () => {
        show(k);
        bringPhoneIntoView();
      }),
    );
    prevBtn.addEventListener('click', () => {
      if (cur > 0) show(cur - 1);
      else jelly(prevBtn, 0.5);
      bringPhoneIntoView();
    });
    nextBtn.addEventListener('click', () => {
      show(cur >= N - 1 ? 0 : cur + 1);
      bringPhoneIntoView();
    });
    playBtn.addEventListener('click', () => (playing ? stopAuto() : startAuto()));

    player.addEventListener('keydown', (e) => {
      const keys: Record<string, number> = { ArrowLeft: cur - 1, ArrowRight: cur + 1, Home: 0, End: N - 1 };
      if (!(e.key in keys) || e.altKey || e.ctrlKey || e.metaKey) return;
      const next = Math.max(0, Math.min(N - 1, keys[e.key]));
      e.preventDefault();
      if (next !== cur) show(next);
      else stopAuto();
      if ((e.target as Element).closest('[data-tut-steps]')) stepBtns[next].focus();
    });

    // Idle bits pause off screen; autoplay stops when the visitor scrolls away.
    ScrollTrigger.create({
      trigger: root,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => {
        root.classList.toggle('is-off', !self.isActive);
        if (!self.isActive) stopAuto();
      },
    });

    /* ------------------------------------------------------------------
       Entrance
       ------------------------------------------------------------------ */
    if (reduced) return;

    // Heading: the marker aside gets scribbled on after the title lands.
    gsap
      .timeline({ scrollTrigger: { trigger: $('.tut-head'), start: 'top 82%', once: true } })
      .from($('.tut-title'), { y: 30, scaleY: 0.8, opacity: 0, duration: 0.6, ease: EASE.pop, transformOrigin: '0 100%' })
      .from($('.tut-aside'), { scale: 0.3, rotation: -30, opacity: 0, duration: 0.55, ease: EASE.pop }, 0.3)
      .from($$('.tut-aside__arrow path'), { drawSVG: '0%', duration: 0.5, ease: 'power2.inOut', stagger: 0.12 }, 0.55)
      .from($$('.tut-intro > *'), { y: 24, opacity: 0, duration: 0.55, ease: EASE.out, stagger: 0.1 }, 0.15);

    // Phone pops onto its cloud, then step 1 plays once.
    gsap
      .timeline({
        scrollTrigger: { trigger: stage, start: 'top 72%', once: true },
        onStart: () => {
          if (cur === 0 && !anim && !trans) playStep(0, 0.55);
        },
      })
      .from($('.tut-cloud', stage), { scaleX: 0.4, scaleY: 0.2, opacity: 0, duration: 0.8, ease: EASE.jelly, transformOrigin: '50% 100%' }, 0)
      .from(phone, { yPercent: 18, scale: 0.55, rotation: -16, opacity: 0, duration: 0.75, ease: EASE.pop }, 0.08)
      .from($$('.tut-deco', stage), { scale: 0, opacity: 0, duration: 0.5, ease: EASE.pop, stagger: 0.1 }, 0.4)
      .from(
        $$('.tut-controls .btn'),
        { y: 20, scale: 0.6, autoAlpha: 0, duration: 0.5, ease: EASE.pop, stagger: 0.06, clearProps: 'opacity,visibility,transform' },
        0.3,
      );

    // Steps list: numbers stamp down one after another.
    gsap.from($$('.tut-step'), {
      x: 30,
      opacity: 0,
      duration: 0.55,
      ease: EASE.pop,
      stagger: 0.07,
      scrollTrigger: { trigger: $('[data-tut-steps]'), start: 'top 95%', once: true },
    });

    // Tips get slapped onto the page like stickers.
    gsap.from($$('.tut-note'), {
      scale: 1.35,
      y: -24,
      rotation: (k: number) => [-9, 10, -7][k] ?? 0,
      opacity: 0,
      duration: 0.6,
      ease: 'back.out(2.6)',
      stagger: 0.14,
      clearProps: 'transform',
      scrollTrigger: { trigger: $('.tut-notes'), start: 'top 82%', once: true },
    });
    gsap.from($$('.tut-tips__h, .tut-tips__squig path'), {
      opacity: 0,
      y: 10,
      duration: 0.4,
      scrollTrigger: { trigger: $('.tut-tips'), start: 'top 85%', once: true },
    });
  });
}

/* ==========================================================================
   The "Music & sleep mode" guide: a <dialog> opened from the third tip.

   Same rules as the tutorial above: every drawn screen's CSS state is its
   finished state, step animations use from()/fromTo(), only one screen is
   ever up, and interrupting a swap cuts straight to the new screen.
   ========================================================================== */
function initGuide(root: HTMLElement) {
  const dlg = root.querySelector<HTMLDialogElement>('[data-sc]');
  const opener = root.querySelector<HTMLAnchorElement>('[data-sc-open]');
  if (!dlg || !opener || typeof dlg.showModal !== 'function') return;

  const $ = <T extends Element = HTMLElement>(sel: string, el: ParentNode = dlg) => el.querySelector<T>(sel)!;
  const $$ = <T extends Element = HTMLElement>(sel: string, el: ParentNode = dlg) => Array.from(el.querySelectorAll<T>(sel));

  const screens = $$('[data-sc-scr]');
  const lists = $$('[data-sc-list]');
  const routineBtns = $$<HTMLButtonElement>('[data-sc-routine]');
  const dots = $$('[data-sc-dot]');
  const phone = $('[data-sc-phone]');
  const kc = $('[data-sc-kc]');
  const body = $('[data-sc-body]');
  const numEl = $('[data-sc-n]');
  const prevBtn = $<HTMLButtonElement>('[data-sc-prev]');
  const nextBtn = $<HTMLButtonElement>('[data-sc-next]');
  const nextLbl = $('[data-sc-next-lbl]');
  const live = $('[data-sc-live]');
  const N = screens.length;
  const SCAN = 2;
  const TEST = N - 1;

  let routine = dlg.dataset.routine ?? 'music';
  let cur = 0;
  let shown = 0;
  let trans: gsap.core.Timeline | null = null;
  let anim: gsap.core.Timeline | null = null;
  let kcTween: gsap.core.Tween | null = null;

  const list = () => lists.find((l) => l.dataset.scList === routine)!;
  const visible = (els: HTMLElement[]) => els.filter((e) => e.offsetParent !== null);

  /* ---------- Keychain: held to the top of the phone for Scan and Test ---------- */
  const KC_REST = { autoAlpha: 1, scale: 1, xPercent: 0, yPercent: 0, rotation: 12 };
  const KC_AWAY = { xPercent: 80, yPercent: -90, rotation: 44 };
  gsap.set(kc, { ...KC_REST, autoAlpha: 0, transformOrigin: '50% 10%' });
  const usesKc = (i: number) => i === SCAN || i === TEST;

  function kcFor(i: number) {
    kcTween?.kill();
    if (reduced) {
      gsap.set(kc, usesKc(i) ? KC_REST : { autoAlpha: 0 });
      return;
    }
    if (!usesKc(i)) kcTween = gsap.to(kc, { autoAlpha: 0, ...KC_AWAY, scale: 0.8, duration: 0.3, ease: 'power2.in' });
    else gsap.set(kc, { ...KC_AWAY, autoAlpha: 0, scale: 0.6 });
  }

  /* ---------- What each screen does when it arrives ---------- */
  function build(i: number) {
    const scr = screens[i];
    const tl = gsap.timeline();
    const rows = $$('[data-in]', scr);
    if (rows.length) tl.from(rows, { y: 14, opacity: 0, duration: 0.35, ease: EASE.pop, stagger: 0.05 }, 0);
    // The "press here" marks land last, so the eye goes to them.
    const presses = visible($$('.sc-press', scr));
    const land = (at: number) => {
      // Opacity goes on a custom property so it never fights the rows' own fade.
      presses.forEach((p, k) => tl.fromTo(p, { '--sc-mark': 0 }, { '--sc-mark': 1, duration: 0.25, ease: 'none' }, at + k * 0.3));
    };

    const typed = visible($$('[data-sc-type]', scr))[0];
    const type = (at: number) => {
      if (!typed) return at;
      const full = typed.textContent ?? '';
      tl.from(typed, { text: '', duration: full.length * 0.06, ease: 'none' }, at);
      return at + full.length * 0.06;
    };

    switch (scr.dataset.scScr) {
      case '2': // Scan: the sheet slides up, the keychain swings in to the top of the phone
        tl.from($('[data-sc-sheet]', scr), { yPercent: 120, duration: 0.55, ease: EASE.bubble }, 0.75)
          .to(kc, { autoAlpha: 1, scale: 1, ...KC_AWAY, duration: 0.2, ease: 'power2.out' }, 1.1)
          .to(kc, { xPercent: 0, yPercent: 0, rotation: 12, duration: 1, ease: 'elastic.out(1, 0.5)' }, 1.3)
          .fromTo($$('.kc__waves path', kc), { opacity: 0.3 }, { opacity: 1, duration: 0.2, stagger: 0.1, repeat: 2, yoyo: true }, 1.7)
          .call(() => jelly(phone, 0.4), [], 1.75);
        land(0.35);
        break;
      case '3': // Name This Tag: the alert pops, the name types itself
        tl.from($('[data-sc-alert]', scr), { scale: 1.18, opacity: 0, duration: 0.3, ease: 'power2.out' }, 0.1);
        land(type(0.45) + 0.1);
        break;
      case '4': // Run Immediately gets its tick
        tl.from($('[data-sc-tick]', scr), { opacity: 0, duration: 0.01 }, 0.95);
        land(0.5);
        break;
      case '6': // The action's name types into the search field
        land(type(0.3) + 0.1);
        break;
      case '7': {
        // The pale placeholder turns into the choice
        const token = visible($$('[data-sc-token]', scr))[0];
        if (token) {
          tl.from(token, { text: token.dataset.scToken ?? '', duration: 0.01 }, 1.1).call(() => jelly(token, 1.2), [], 1.1);
        }
        land(0.45);
        break;
      }
      case '8': // The new automation drops into the list
        tl.from($('[data-sc-saved]', scr), { scale: 0.7, opacity: 0, duration: 0.55, ease: EASE.pop }, 0.2);
        land(0.7);
        break;
      case '9': // Test: keychain taps the top, the phone wobbles, the result arrives
        tl.to(kc, { autoAlpha: 1, scale: 1, xPercent: 30, yPercent: -50, rotation: 32, duration: 0.3, ease: 'power2.out' }, 0.25)
          .to(kc, { xPercent: 0, yPercent: 0, rotation: 12, duration: 0.3, ease: 'power3.in' }, 0.6)
          .fromTo(kc, { y: 0 }, { y: -6, duration: 0.12, yoyo: true, repeat: 1 }, 0.9)
          .call(() => jelly(phone, 0.5), [], 0.9)
          .fromTo($$('.kc__waves path', kc), { opacity: 0.3 }, { opacity: 1, duration: 0.18, stagger: 0.08, repeat: 2, yoyo: true }, 0.9)
          .from($('[data-sc-result]', scr), { yPercent: -160, scale: 0.8, opacity: 0, duration: 0.6, ease: EASE.bubble }, 1.15);
        break;
      default:
        land(0.4);
    }
    return tl;
  }

  /* ---------- Screen switching (the tutorial's rubbery swap) ---------- */
  function hideScreen(s: HTMLElement) {
    s.hidden = true;
    gsap.set(s, { clearProps: 'transform,opacity' });
  }
  function finishAnim() {
    if (anim) {
      anim.progress(1, true).kill();
      anim = null;
    }
  }
  function playStep(i: number, delay = 0) {
    if (reduced) return;
    anim = build(i);
    if (delay) anim.delay(delay);
  }

  function updateUI(i: number, announce = true) {
    lists.forEach((l) => (l.hidden = l !== list()));
    const items = $$('[data-sc-step]', list());
    items.forEach((li, k) => (li.hidden = k !== i));
    dots.forEach((d, k) => {
      d.toggleAttribute('data-on', k === i);
      d.toggleAttribute('data-done', k < i);
    });
    numEl.textContent = String(i + 1);
    prevBtn.setAttribute('aria-disabled', String(i === 0));
    nextLbl.textContent = i === N - 1 ? 'Finish' : 'Next';
    const label = routineBtns.find((b) => b.dataset.scRoutine === routine)?.textContent?.trim() ?? '';
    const title = $('.sc-step__h', items[i]).textContent?.trim() ?? '';
    if (announce) live.textContent = `${label}, step ${i + 1} of ${N}: ${title}`;
    if (!reduced && dlg!.open) {
      jelly(numEl, 1.3);
      gsap.from(items[i], { y: 12, opacity: 0, duration: 0.4, ease: EASE.pop, overwrite: true });
    }
  }

  function show(i: number, opts: { instant?: boolean; announce?: boolean } = {}) {
    i = Math.max(0, Math.min(N - 1, i));
    const from = shown;
    const interrupted = !!trans && trans.isActive();
    cur = i;
    body.scrollTop = 0; // phones: the drawn screen and its step are back in view
    updateUI(i, opts.announce ?? true);
    finishAnim();
    trans?.kill();
    trans = null;
    kcFor(i);
    const target = screens[i];

    if (reduced || opts.instant) {
      screens.forEach((s, k) => k !== i && hideScreen(s));
      const wasHidden = target.hidden;
      target.hidden = false;
      shown = i;
      if (reduced) {
        if (wasHidden) gsap.fromTo(target, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power1.out' });
      } else playStep(i, 0.35);
      return;
    }
    if (from === i && !interrupted) {
      jelly(target, 0.6);
      playStep(i);
      return;
    }
    trans = gsap.timeline();
    if (interrupted) {
      screens.forEach((s, k) => k !== i && hideScreen(s));
    } else {
      trans.to(screens[from], { scaleY: 0.12, scaleX: 1.22, opacity: 0, transformOrigin: '50% 100%', duration: 0.2, ease: 'power2.in' });
      trans.call(() => hideScreen(screens[from]));
    }
    trans.call(() => {
      playStep(i, 0.12);
      target.hidden = false;
      shown = i;
    });
    trans.fromTo(
      target,
      { scaleX: 0.62, scaleY: 1.3, transformOrigin: '50% 85%' },
      { scaleX: 1, scaleY: 1, duration: 0.75, ease: EASE.jelly },
    );
    trans.fromTo(target, { opacity: 0 }, { opacity: 1, duration: 0.15, ease: 'none' }, '<');
  }

  function setRoutine(id: string) {
    if (id === routine) return;
    routine = id;
    finishAnim();
    dlg!.dataset.routine = id;
    routineBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.scRoutine === id)));
    show(cur);
  }

  /* ---------- Open / close ---------- */
  const html = document.documentElement;
  function lockScroll(on: boolean) {
    if (on) {
      const gap = window.innerWidth - html.clientWidth;
      html.style.overflow = 'hidden';
      if (gap > 0) html.style.paddingRight = `${gap}px`;
    } else {
      html.style.overflow = '';
      html.style.paddingRight = '';
    }
  }
  function open() {
    if (dlg!.open) return;
    lockScroll(true);
    dlg!.showModal();
    body.scrollTop = 0;
    show(0, { instant: true, announce: false });
    if (!reduced) gsap.fromTo(dlg, { scale: 0.86, y: 30, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.5, ease: EASE.pop, clearProps: 'transform,opacity' });
  }

  // The tip is a link to the written steps without JS; here it becomes the dialog's button.
  opener.setAttribute('role', 'button');
  opener.setAttribute('aria-haspopup', 'dialog');
  opener.addEventListener('click', (e) => {
    e.preventDefault();
    open();
  });
  opener.addEventListener('keydown', (e) => {
    if (e.key !== ' ') return;
    e.preventDefault();
    open();
  });

  dlg.addEventListener('close', () => {
    finishAnim();
    trans?.kill();
    trans = null;
    kcTween?.kill();
    gsap.set(kc, { autoAlpha: 0 });
    lockScroll(false);
    opener.focus({ preventScroll: true });
  });
  $('[data-sc-close]').addEventListener('click', () => dlg.close());
  // A click on the dimmed backdrop lands on the dialog element itself.
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });

  routineBtns.forEach((b) => b.addEventListener('click', () => setRoutine(b.dataset.scRoutine!)));
  prevBtn.addEventListener('click', () => (cur > 0 ? show(cur - 1) : jelly(prevBtn, 0.5)));
  nextBtn.addEventListener('click', () => (cur >= N - 1 ? dlg.close() : show(cur + 1)));
  dlg.addEventListener('keydown', (e) => {
    const keys: Record<string, number> = { ArrowLeft: cur - 1, ArrowRight: cur + 1, Home: 0, End: N - 1 };
    if (!(e.key in keys) || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const next = Math.max(0, Math.min(N - 1, keys[e.key]));
    if (next !== cur) show(next);
  });
}
