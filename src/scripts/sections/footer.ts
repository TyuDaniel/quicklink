/**
 * Footer choreography.
 *  - The logo squishes up out of the floor and jellies to rest, then the
 *    keychain drops onto its "k" and swings to rest.
 *  - The keychain is a damped pendulum: hover pushes it the way the pointer
 *    moves, a tap or Enter gives it a good shove. The disc lags behind.
 *  - The marquee pauses off screen (CSS handles hover + reduced motion).
 */
import { gsap, ScrollTrigger, reduced, ready, EASE } from '../motion';

ready(() => {
  const root = document.querySelector<HTMLElement>('.footer');
  if (!root) return;

  // Pause the marquee loop while the footer is off screen.
  ScrollTrigger.create({
    trigger: root,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => root.classList.toggle('is-off', !self.isActive),
  });
  if (!ScrollTrigger.isInViewport(root)) root.classList.add('is-off');

  if (reduced) return;

  const btn = root.querySelector<HTMLButtonElement>('[data-footer-kc]');
  const swing = btn?.querySelector<SVGGElement>('.kc__swing');
  const disc = btn?.querySelector<SVGGElement>('.kc__disc');
  const mark = root.querySelector<HTMLElement>('.footer-wm__mark');

  /* ---------- Pendulum ---------- */
  let angle = 0; // degrees
  let vel = 0; // degrees / second
  let lag = 0;
  let running = false;
  const K = 38; // stiffness (gravity / length)
  const DAMP = 1.15;

  const tick = (_t: number, dtMs: number) => {
    const dt = Math.min(dtMs, 40) / 1000;
    const acc = -K * Math.sin((angle * Math.PI) / 180) * 57.3 - DAMP * vel;
    vel += acc * dt;
    angle += vel * dt;
    angle = gsap.utils.clamp(-70, 70, angle);
    lag += ((-angle * 0.45) - lag) * Math.min(1, dt * 9);
    if (swing) gsap.set(swing, { rotation: angle, svgOrigin: '150 18' });
    if (disc) gsap.set(disc, { rotation: lag, svgOrigin: '150 238' });
    if (Math.abs(angle) < 0.05 && Math.abs(vel) < 0.3 && Math.abs(lag) < 0.05) {
      gsap.ticker.remove(tick);
      running = false;
    }
  };
  const push = (impulse: number) => {
    vel += impulse;
    if (!running) {
      running = true;
      gsap.ticker.add(tick);
    }
  };

  if (btn && swing) {
    let lastX: number | null = null;
    btn.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      lastX = e.clientX;
    });
    btn.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || lastX === null) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      push(gsap.utils.clamp(-40, 40, dx * 6));
    });
    btn.addEventListener('pointerleave', () => (lastX = null));
    let dir = 1;
    btn.addEventListener('click', (e) => {
      // Push away from where it was tapped; keyboard alternates sides.
      if (e.detail > 0) {
        const r = btn.getBoundingClientRect();
        dir = e.clientX < r.left + r.width / 2 ? 1 : -1;
      } else dir = -dir;
      push(dir * 220);
    });
  }

  /* ---------- Arrival ---------- */
  const tl = gsap.timeline({
    scrollTrigger: { trigger: root.querySelector('.footer-wm'), start: 'top 85%', once: true },
  });
  if (mark) {
    tl.from(mark, {
      yPercent: 28,
      scaleY: 0.5,
      scaleX: 1.18,
      rotation: -4,
      transformOrigin: '50% 100%',
      duration: 0.95,
      ease: EASE.jelly,
      clearProps: 'transform',
    }).from(mark, { opacity: 0, duration: 0.18, ease: 'none' }, 0);
  }
  if (btn) {
    tl.from(btn, { y: -120, opacity: 0, duration: 0.45, ease: 'power3.in' }, 0.35).add(() => push(160), '>');
  }
  const sign = root.querySelector('.footer-sign');
  if (sign) tl.from(sign, { scale: 0.5, opacity: 0, rotation: -14, duration: 0.7, ease: EASE.pop }, 0.6);
});
