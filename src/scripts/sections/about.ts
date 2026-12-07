/**
 * About us choreography.
 *  - The three "made by us" stamps slam down one after another like a rubber
 *    stamp: drop from above the page, squash on impact, an ink ring puffs out.
 *  - The poster opens in a closer-look dialog (falls back to the image link).
 * Poster parallax and team badge pop-in use the declarative kit attributes.
 */
import { gsap, reduced, ready, EASE } from '../motion';

ready(() => {
  const root = document.querySelector<HTMLElement>('#about');
  if (!root) return;

  /* ---------- Stamps ---------- */
  const stamps = Array.from(root.querySelectorAll<HTMLElement>('.about-stamp'));
  const byus = root.querySelector<HTMLElement>('.about-byus');
  if (stamps.length && !reduced) {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: root.querySelector('.about-stamps'), start: 'top 82%', once: true },
    });
    stamps.forEach((el, i) => {
      const at = i * 0.32;
      tl.from(
        el,
        { scale: 2.1, rotation: i % 2 ? -16 : 16, opacity: 0, duration: 0.3, ease: 'power3.in' },
        at,
      )
        .to(el, { scaleX: 1.1, scaleY: 0.88, duration: 0.07, ease: 'power2.out' }, at + 0.3)
        .to(el, { scaleX: 1, scaleY: 1, duration: 0.6, ease: EASE.jelly }, at + 0.37)
        .add(() => inkRing(el), at + 0.3);
    });
    if (byus) {
      tl.from(byus, { scale: 0.4, opacity: 0, rotation: -20, duration: 0.6, ease: EASE.pop }, stamps.length * 0.32 + 0.1);
    }
  }

  function inkRing(el: HTMLElement) {
    const ring = document.createElement('i');
    ring.className = 'about-ink';
    Object.assign(ring.style, {
      position: 'absolute',
      inset: '6%',
      borderRadius: '50%',
      border: '3px solid var(--blue-soft)',
      pointerEvents: 'none',
      zIndex: '-1',
    });
    el.appendChild(ring);
    gsap.fromTo(
      ring,
      { scale: 0.9, opacity: 0.9 },
      { scale: 1.45, opacity: 0, duration: 0.55, ease: 'expo.out', onComplete: () => ring.remove() },
    );
  }

  /* ---------- Poster: closer look ---------- */
  const open = root.querySelector<HTMLAnchorElement>('[data-poster-open]');
  const dialog = root.querySelector<HTMLDialogElement>('[data-poster-dialog]');
  const inner = dialog?.querySelector<HTMLElement>('.about-look__inner');
  if (open && dialog && typeof dialog.showModal === 'function') {
    open.addEventListener('click', (e) => {
      e.preventDefault();
      dialog.showModal();
      if (reduced) {
        gsap.fromTo(inner!, { opacity: 0 }, { opacity: 1, duration: 0.2 });
      } else {
        gsap.fromTo(
          inner!,
          { scale: 0.7, rotation: 6, y: 40, opacity: 0 },
          { scale: 1, rotation: 0, y: 0, opacity: 1, duration: 0.6, ease: EASE.pop },
        );
      }
    });
    const close = () => {
      if (!dialog.open) return;
      if (reduced) return dialog.close();
      gsap.to(inner!, {
        scale: 0.85,
        rotation: -4,
        opacity: 0,
        duration: 0.22,
        ease: 'power2.in',
        onComplete: () => {
          dialog.close();
          gsap.set(inner!, { clearProps: 'all' });
        },
      });
    };
    dialog.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t === dialog || t.closest('[data-poster-close]')) close();
    });
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      close();
    });
    dialog.addEventListener('close', () => open.focus({ preventScroll: true }));
  }
});
