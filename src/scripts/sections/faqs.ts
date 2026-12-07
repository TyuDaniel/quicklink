/**
 * FAQs choreography.
 *  - Questions bounce in from alternating sides as the list arrives.
 *  - Pressing a question squishes the bubble (CSS) and it jellies back.
 *  - The question-mark buddy wobbles while on screen, blinks, follows the
 *    pointer with its eyes, and squashes into an "!" while any answer is open.
 */
import { gsap, ScrollTrigger, reduced, ready, EASE } from '../motion';

ready(() => {
  const root = document.querySelector<HTMLElement>('#faqs');
  if (!root) return;
  const items = Array.from(root.querySelectorAll<HTMLDetailsElement>('.faqs-item'));
  const body = root.querySelector<SVGGElement>('.faqs-char__body');
  const q = root.querySelector<SVGGElement>('.faqs-char__q');
  const x = root.querySelector<SVGGElement>('.faqs-char__x');
  const eyes = Array.from(root.querySelectorAll<SVGGElement>('.faqs-char__eye'));
  const pupils = Array.from(root.querySelectorAll<SVGCircleElement>('.faqs-char__pupil'));

  /* ---------- Arrival ---------- */
  if (!reduced) {
    gsap.from(items, {
      x: (i) => (i % 2 ? 36 : -36),
      rotation: (i) => (i % 2 ? 2.5 : -2.5),
      opacity: 0,
      duration: 0.7,
      ease: EASE.pop,
      stagger: 0.06,
      scrollTrigger: { trigger: root.querySelector('[data-faqs-list]'), start: 'top 85%', once: true },
      clearProps: 'transform,opacity',
    });
    const buddy = root.querySelector('.faqs-buddy');
    if (buddy) {
      gsap.from(buddy, {
        scale: 0.3,
        rotation: -25,
        opacity: 0,
        duration: 0.9,
        ease: EASE.jelly,
        scrollTrigger: { trigger: buddy, start: 'top 90%', once: true },
      });
    }
  }

  /* ---------- Press + open state ---------- */
  let showingBang = false;
  const setBuddy = (bang: boolean) => {
    if (!q || !x || !body || bang === showingBang) return;
    showingBang = bang;
    if (reduced) {
      gsap.set(q, { opacity: bang ? 0 : 1 });
      gsap.set(x, { opacity: bang ? 1 : 0 });
      return;
    }
    gsap
      .timeline({ overwrite: 'auto' })
      .to(body, { scaleY: 0.72, scaleX: 1.18, duration: 0.12, ease: 'power2.in' })
      .set(q, { opacity: bang ? 0 : 1 })
      .set(x, { opacity: bang ? 1 : 0 })
      .to(body, { scaleY: 1, scaleX: 1, duration: 0.8, ease: EASE.jelly })
      .fromTo(body, { y: 0 }, { y: -18, duration: 0.18, ease: 'power2.out', yoyo: true, repeat: 1 }, '<');
  };

  items.forEach((item) => {
    const summary = item.querySelector('summary');
    // Jelly runs as a CSS animation on `scale` so GSAP never takes over the
    // summary's CSS translate/scale states (hover, press, open lift).
    summary?.addEventListener('click', () => {
      if (reduced) return;
      summary.classList.remove('is-jelly');
      void summary.offsetWidth;
      summary.classList.add('is-jelly');
    });
    summary?.addEventListener('animationend', () => summary.classList.remove('is-jelly'));
    item.addEventListener('toggle', () => {
      setBuddy(items.some((d) => d.open));
      // The page height changed: keep pinned/scrubbed sections in step.
      if (!reduced) gsap.delayedCall(0.5, () => ScrollTrigger.refresh());
    });
  });

  if (reduced || !body) return;

  /* ---------- Idle: wobble + blink, only while on screen ---------- */
  const wobble = gsap.to(body, {
    rotation: 5,
    duration: 1.6,
    ease: 'sine.inOut',
    yoyo: true,
    repeat: -1,
    paused: true,
    svgOrigin: '100 250',
  });
  gsap.set(body, { rotation: -5, svgOrigin: '100 250' });
  const blink = gsap
    .timeline({ repeat: -1, repeatDelay: 2.8, paused: true })
    .to(eyes, { scaleY: 0.1, transformOrigin: '50% 50%', duration: 0.08, ease: 'power1.in' })
    .to(eyes, { scaleY: 1, duration: 0.14, ease: 'power1.out' });

  ScrollTrigger.create({
    trigger: root,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => {
      root.classList.toggle('is-off', !self.isActive);
      if (self.isActive) {
        wobble.play();
        blink.play();
      } else {
        wobble.pause();
        blink.pause();
      }
    },
  });
  root.classList.add('is-off');

  /* ---------- Eyes follow the pointer ---------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && pupils.length) {
    const tos = pupils.map((p) => ({
      x: gsap.quickTo(p, 'x', { duration: 0.35, ease: 'power3.out' }),
      y: gsap.quickTo(p, 'y', { duration: 0.35, ease: 'power3.out' }),
    }));
    root.addEventListener('pointermove', (e) => {
      pupils.forEach((p, i) => {
        const r = p.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const a = Math.atan2(dy, dx);
        const d = Math.min(1, Math.hypot(dx, dy) / 200);
        tos[i].x(Math.cos(a) * 4 * d - 2);
        tos[i].y(Math.sin(a) * 5 * d - 1);
      });
    });
  }
});
