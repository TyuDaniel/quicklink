/**
 * Buy section: live keychain preview + order form.
 * Reads its data from the JSON in [data-buy][data-config] (built from site.ts).
 *
 * No backend of our own. "Send order" posts the order as JSON to FormSubmit
 * (cfg.endpoint, from contact.orderEndpoint in site.ts), which emails it to the
 * team. If that fails the visitor keeps everything they typed and is offered a
 * filled-in mailto: link and "Copy order" instead.
 */
import { gsap, ScrollTrigger, reduced, ready, EASE, jelly, sparks, ripple } from '../motion';

type Config = {
  brand: string;
  currency: string;
  price: number;
  max: number;
  designs: { id: string; label: string }[];
  colours: { id: string; label: string; body: string; print: string }[];
  uses: { id: string; label: string; need: string }[];
  email: string;
  /** FormSubmit AJAX address the order is posted to. */
  endpoint: string;
  /** Form field names, which are also the row labels in the team's email. */
  fields: Record<'design' | 'colour' | 'use' | 'details' | 'quantity' | 'total' | 'name' | 'email' | 'note', string>;
};

/** How long to wait for FormSubmit before offering the backup routes. */
const SEND_TIMEOUT = 12000;

type Order = {
  design?: Config['designs'][number];
  colour?: Config['colours'][number];
  use?: Config['uses'][number];
  details: string;
  qty: number;
  name: string;
  email: string;
  note: string;
};

const ERR_ICON =
  '<svg class="buy-err-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#0b286c"/><path d="M12 6.8v6.4" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="17.2" r="1.7" fill="#ffd23f"/></svg>';

ready(() => {
  document.querySelectorAll<HTMLElement>('[data-buy]').forEach(init);
});

function init(root: HTMLElement) {
  const cfg: Config = JSON.parse(root.dataset.config || '{}');
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const $$ = <T extends Element = HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));

  const form = $<HTMLFormElement>('[data-form]');
  form.noValidate = true; // our own validation from here on (native validation stays as the no-JS fallback)
  const qtyInput = $<HTMLInputElement>('[data-field="quantity"]');
  const details = $<HTMLTextAreaElement>('[data-field="details"]');
  const nameInput = $<HTMLInputElement>('[data-field="name"]');
  const emailInput = $<HTMLInputElement>('[data-field="email"]');
  const noteInput = $<HTMLInputElement>('[data-field="note"]');
  const honey = $<HTMLInputElement>('[data-honey]');
  const sendBtn = $<HTMLButtonElement>('[data-send]');
  const sendLabel = $('[data-send-label]');
  const fail = $('[data-fail]');
  const live = $('[data-live]');
  const multiDesign = cfg.designs.length > 1;
  const multiColour = cfg.colours.length > 1;
  const needText = $('[data-need-text]');
  const summary = $('[data-summary]');
  const totalEl = $('[data-total]');
  const stepBtns = $$<HTMLButtonElement>('[data-qty]');
  const done = $('[data-done]');

  const stage = $('[data-stage]');
  const hang = $('[data-hang]');
  const kc = $('[data-kc]');
  const tag = $('[data-tag]');
  const tagCard = $('[data-tag-card]');
  const tagText = $('[data-tag-text]');
  const minis = $$('[data-mini]');
  const price = $('[data-price]');

  /* Money is counted in whole cents, so 3 × €6.99 is €20.97 and never €20.969999. */
  const priceCents = Math.round(cfg.price * 100);
  const hasCents = priceCents % 100 !== 0;
  const money = (cents: number) =>
    cfg.currency + (hasCents ? `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}` : String(cents / 100));
  const total = (o: Order) => money(o.qty * priceCents);
  const clampQty = (n: number) => Math.min(cfg.max, Math.max(1, Math.round(n) || 1));
  /** The id of the chosen option in a picker ("design", "colour" or "use"). */
  const radio = (pick: string) => form.querySelector<HTMLInputElement>(`input[data-pick="${pick}"]:checked`)?.dataset.id;
  const picks = (pick: string) => Array.from(form.querySelectorAll<HTMLInputElement>(`input[data-pick="${pick}"]`));

  function read(): Order {
    return {
      design: multiDesign ? cfg.designs.find((d) => d.id === radio('design')) : cfg.designs[0],
      colour: cfg.colours.find((c) => c.id === radio('colour')) ?? cfg.colours[0],
      use: cfg.uses.find((u) => u.id === radio('use')),
      details: details.value.trim(),
      qty: clampQty(Number(qtyInput.value)),
      name: nameInput.value.trim(),
      email: emailInput.value.trim(),
      note: noteInput.value.trim(),
    };
  }

  const summaryLine = (o: Order) =>
    [`${o.qty} × ${cfg.brand}`, multiDesign ? o.design?.label : '', multiColour ? o.colour?.label : '', o.use?.label]
      .filter(Boolean)
      .join(', ') + ` · ${total(o)}`;

  /** The order as a plain email, for the backup routes (mailto and copy). */
  function compose(o: Order) {
    const item = multiDesign
      ? `${cfg.brand} keychain`
      : `${cfg.brand} keychain${o.design ? ` (${o.design.label.toLowerCase()})` : ''}`;
    const lines = [
      `Hi ${cfg.brand} team,`,
      '',
      'I’d like to order:',
      '',
      `${o.qty} × ${item}`,
      ...(multiDesign ? [`Design: ${o.design?.label ?? ''}`] : []),
      ...(multiColour ? [`Colour: ${o.colour?.label ?? ''}`] : []),
      `What it does: ${o.use?.label ?? ''}`,
      '',
      'Link or details to programme:',
      o.details,
      '',
      `Total: ${total(o)} (${o.qty} × ${money(priceCents)})`,
      '',
      `Name: ${o.name}`,
      `Email: ${o.email}`,
      ...(o.note ? ['', `Note: ${o.note}`] : []),
      '',
      'Thanks!',
      o.name,
    ];
    const subject = `${cfg.brand} order: ${o.qty} × ${o.use?.label ?? ''}`;
    return { subject, body: lines.join('\n') };
  }
  const orderText = (o: Order) => {
    const { subject, body } = compose(o);
    return `To: ${cfg.email}\nSubject: ${subject}\n\n${body}`;
  };

  const mailto = (o: Order) => {
    const { subject, body } = compose(o);
    const enc = (s: string) => encodeURIComponent(s.replace(/\r?\n/g, '\r\n'));
    return `mailto:${cfg.email}?subject=${enc(subject)}&body=${enc(body)}`;
  };

  /**
   * What FormSubmit receives. Plain keys become rows in the team's email;
   * keys starting with "_" are FormSubmit settings (formsubmit.co/documentation).
   */
  function payload(o: Order): Record<string, string> {
    const f = cfg.fields;
    return {
      [f.name]: o.name,
      [f.email]: o.email,
      [f.use]: o.use?.label ?? '',
      [f.details]: o.details,
      [f.quantity]: String(o.qty),
      [f.total]: `${total(o)} (${o.qty} × ${money(priceCents)})`,
      ...(multiDesign ? { [f.design]: o.design?.label ?? '' } : {}),
      ...(multiColour ? { [f.colour]: o.colour?.label ?? '' } : {}),
      ...(o.note ? { [f.note]: o.note } : {}),
      _subject: `New ${cfg.brand} order: ${o.qty} × ${o.use?.label ?? ''}`,
      _replyto: o.email, // the team presses Reply and it goes to the customer
      _template: 'table',
      _captcha: 'false',
      _honey: honey.value, // empty for people; FormSubmit drops the order if a bot filled it
    };
  }

  /* ------------------------------------------------------------------ */
  /* Preview: pendulum swing                                             */
  /* ------------------------------------------------------------------ */
  gsap.set(hang, { transformOrigin: '50% 4%' });
  gsap.set(kc, { transformOrigin: '50% 30%' });
  let angle = 0;
  let vel = 0;
  let onScreen = false;
  const setHang = gsap.quickSetter(hang, 'rotation', 'deg') as (v: number) => void;
  const setTag = gsap.quickSetter(tag, 'rotation', 'deg') as (v: number) => void;
  const setPrice = gsap.quickSetter(price, 'y', 'px') as (v: number) => void;

  function tick(time: number, dtMs: number) {
    const dt = Math.min(dtMs / 1000, 0.05);
    const acc = -38 * angle - 2.4 * vel;
    vel += acc * dt;
    angle = gsap.utils.clamp(-28, 28, angle + vel * dt);
    const idle = Math.sin(time * 1.5) * 2.4 + Math.sin(time * 0.7) * 0.8;
    const a = angle + idle;
    setHang(a);
    setTag(-a * 0.7 + Math.sin(time * 2.1) * 1.5); // the tag lags behind: secondary motion
    setPrice(Math.sin(time * 1.2 + 1) * 5);
  }
  const kick = (v: number) => {
    if (!reduced) vel += v;
  };

  if (!reduced) {
    ScrollTrigger.create({
      trigger: root,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => {
        onScreen = self.isActive;
        if (onScreen) gsap.ticker.add(tick);
        else gsap.ticker.remove(tick);
      },
    });
    // The keychain reacts to the visitor brushing past it.
    stage.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      vel += gsap.utils.clamp(-6, 6, e.movementX) * 1.4;
    });
    stage.addEventListener('pointerdown', (e) => {
      const r = stage.getBoundingClientRect();
      kick(e.clientX < r.left + r.width / 2 ? 70 : -70);
      jelly(kc, 0.8);
    });
  }

  const discCentre = () => {
    const face = kc.querySelector<HTMLElement>('.buy__face:not([hidden]) .kc__disc') ?? kc;
    const r = face.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, el: face };
  };

  /* ------------------------------------------------------------------ */
  /* Reactions                                                           */
  /* ------------------------------------------------------------------ */
  let currentFace = (multiDesign && radio('design')) || cfg.designs[0]?.id;

  function showFace(id: string) {
    root.querySelectorAll<HTMLElement>('.buy__face').forEach((f) => (f.hidden = f.dataset.face !== id));
  }

  /* Coin-flip to another face. Only ever runs when site.ts lists more than one design. */
  function flipTo(id: string) {
    if (id === currentFace) return;
    const from = kc.querySelector<SVGGElement>(`[data-main-face][data-face="${currentFace}"] .kc__disc`);
    const to = kc.querySelector<SVGGElement>(`[data-main-face][data-face="${id}"] .kc__disc`);
    currentFace = id;
    if (reduced || !from || !to) {
      showFace(id);
      return;
    }
    gsap.killTweensOf([from, to]);
    gsap
      .timeline()
      .to(from, { scaleX: 0, svgOrigin: '150 376', duration: 0.14, ease: 'power2.in' })
      .add(() => {
        gsap.set(from, { scaleX: 1, svgOrigin: '150 376' });
        showFace(id);
        gsap.set(to, { scaleX: 0, svgOrigin: '150 376' });
      })
      .to(to, { scaleX: 1, svgOrigin: '150 376', duration: 0.55, ease: EASE.pop })
      .add(() => {
        const c = discCentre();
        sparks(c.x, c.y - c.el.getBoundingClientRect().height * 0.55, 6);
      }, '<0.05');
    kick(gsap.utils.random([-1, 1]) * 55);
    gsap.fromTo(kc, { scale: 1 }, { scale: 1.08, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out' });
  }

  function setColour(c: Config['colours'][number] | undefined, animate: boolean) {
    if (!c) return;
    root.style.setProperty('--buy-body', c.body);
    root.style.setProperty('--buy-print', c.print);
    if (!animate || reduced) return;
    const centre = discCentre();
    sparks(centre.x, centre.y, 10, c.print);
    sparks(centre.x, centre.y, 6, c.body);
    ripple(centre.el, { color: c.print, rings: 2, size: centre.el.getBoundingClientRect().width * 1.6 });
    jelly(kc, 1.1);
    kick(40);
  }

  let tagShown = false;
  function setUse(u: Config['uses'][number] | undefined, animate: boolean) {
    needText.textContent = u ? u.need : 'Pick what it should do above and we’ll tell you exactly what to put here.';
    if (!u) {
      tag.hidden = true;
      tagShown = false;
      return;
    }
    tagText.textContent = u.label;
    tag.hidden = false;
    if (!animate || reduced) {
      tagShown = true;
      return;
    }
    gsap.killTweensOf(tagCard);
    if (!tagShown) {
      gsap.fromTo(
        tagCard,
        { y: -36, scale: 0.4, rotation: -40, opacity: 0 },
        { y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.9, ease: EASE.jelly },
      );
    } else {
      gsap.fromTo(tagCard, { rotation: 22, scale: 0.92 }, { rotation: 0, scale: 1, duration: 0.9, ease: EASE.jelly });
    }
    tagShown = true;
    kick(-35);
    // needed-text nudge so eyes follow to the field that changed
    gsap.fromTo(needText, { opacity: 0.2, x: -6 }, { opacity: 1, x: 0, duration: 0.4, ease: EASE.out });
  }

  /* quantity: jelly + fan of extra discs behind the main one */
  const FAN = [
    { r: -26, x: -8 },
    { r: 26, x: 8 },
    { r: -46, x: -14 },
  ];
  const REST = [
    { r: -18, x: -5 },
    { r: 18, x: 5 },
    { r: -32, x: -9 },
  ];
  function setMinis(qty: number, animate: boolean) {
    const n = Math.min(qty - 1, minis.length);
    minis.forEach((m, i) => {
      const on = i < n;
      gsap.killTweensOf(m);
      if (!animate || reduced) {
        gsap.set(m, { opacity: on ? 1 : 0, rotation: on ? REST[i].r : 0, xPercent: on ? REST[i].x : 0 });
        return;
      }
      if (on) {
        gsap
          .timeline()
          .to(m, { opacity: 1, rotation: FAN[i].r, xPercent: FAN[i].x, duration: 0.4, ease: EASE.pop, delay: i * 0.04 })
          .to(m, { rotation: REST[i].r, xPercent: REST[i].x, duration: 0.8, ease: EASE.jelly }, '+=0.45');
      } else {
        gsap.to(m, { opacity: 0, rotation: 0, xPercent: 0, duration: 0.3, ease: 'power2.in' });
      }
    });
  }

  let lastTotal = totalEl.textContent || '';
  let lastQty = 1;
  function setTotal(text: string, dir: number) {
    if (text === lastTotal) return;
    lastTotal = text;
    if (reduced) {
      totalEl.textContent = text;
      return;
    }
    gsap.killTweensOf(totalEl);
    gsap
      .timeline()
      .to(totalEl, { yPercent: dir > 0 ? -90 : 90, opacity: 0, duration: 0.12, ease: 'power2.in' })
      .add(() => {
        totalEl.textContent = text;
      })
      .fromTo(
        totalEl,
        { yPercent: dir > 0 ? 90 : -90, scale: 0.8 },
        { yPercent: 0, opacity: 1, scale: 1, duration: 0.5, ease: EASE.pop },
      );
  }

  function syncStepper(q: number) {
    stepBtns.forEach((b) => {
      const atEdge = Number(b.dataset.qty) < 0 ? q <= 1 : q >= cfg.max;
      b.setAttribute('aria-disabled', String(atEdge));
    });
  }

  function update(animate = true) {
    const o = read();
    summary.textContent = summaryLine(o);
    setTotal(total(o), o.qty - lastQty);
    syncStepper(o.qty);
    if (o.qty !== lastQty) {
      setMinis(o.qty, animate);
      if (animate) {
        jelly(kc, 1.2);
        kick((o.qty > lastQty ? 1 : -1) * 30);
      }
      lastQty = o.qty;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Form wiring                                                         */
  /* ------------------------------------------------------------------ */
  form.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    const pick = t.dataset.pick;
    if (pick === 'design' && t.dataset.id) flipTo(t.dataset.id);
    if (pick === 'colour') setColour(cfg.colours.find((c) => c.id === t.dataset.id), true);
    if (pick === 'use') setUse(cfg.uses.find((u) => u.id === t.dataset.id), true);
    if (t.type === 'radio') {
      const face = t.nextElementSibling;
      if (face && !reduced) gsap.fromTo(face, { scale: 0.9 }, { scale: 1, duration: 0.6, ease: EASE.jelly, clearProps: 'scale' });
    }
    if (t === qtyInput) qtyInput.value = String(clampQty(Number(qtyInput.value)));
    update();
    revalidate(t);
  });
  form.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement;
    if (t === qtyInput) {
      if (qtyInput.value !== '') update();
    }
    revalidate(t);
  });

  stepBtns.forEach((b) =>
    b.addEventListener('click', () => {
      const cur = clampQty(Number(qtyInput.value));
      const next = clampQty(cur + Number(b.dataset.qty));
      if (next === cur) {
        if (!reduced) gsap.fromTo(b, { x: -4 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)' });
        return;
      }
      qtyInput.value = String(next);
      jelly(b, 1.2);
      update();
      revalidate(qtyInput);
    }),
  );

  /* ------------------------------------------------------------------ */
  /* Validation                                                          */
  /* ------------------------------------------------------------------ */
  type Check = { key: string; focus: () => HTMLElement | null; inputs: () => HTMLElement[]; msg: (o: Order) => string };
  const checks: Check[] = [
    // Only asked when there is a design to pick (more than one in site.ts).
    ...(multiDesign
      ? [
          {
            key: 'design',
            focus: () => picks('design')[0] ?? null,
            inputs: () => picks('design'),
            msg: (o: Order) => (o.design ? '' : 'Pick a design for your keychain'),
          },
        ]
      : []),
    {
      key: 'use',
      focus: () => picks('use')[0] ?? null,
      inputs: () => picks('use'),
      msg: (o) => (o.use ? '' : 'Pick what your keychain should do'),
    },
    {
      key: 'details',
      focus: () => details,
      inputs: () => [details],
      msg: (o) => (o.details ? '' : 'Add your link or details so we know what to programme'),
    },
    {
      key: 'quantity',
      focus: () => qtyInput,
      inputs: () => [qtyInput],
      msg: () => {
        const n = Number(qtyInput.value);
        return Number.isInteger(n) && n >= 1 && n <= cfg.max ? '' : `Choose between 1 and ${cfg.max}`;
      },
    },
    {
      key: 'name',
      focus: () => nameInput,
      inputs: () => [nameInput],
      msg: (o) => (o.name ? '' : 'Tell us your name so we know whose it is'),
    },
    {
      key: 'email',
      focus: () => emailInput,
      inputs: () => [emailInput],
      msg: (o) =>
        !o.email
          ? 'Add your email so we can reply to confirm'
          : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(o.email)
            ? ''
            : 'That email doesn’t look quite right. Check for a typo?',
    },
  ];
  const invalid = new Set<string>();

  function setError(c: Check, message: string) {
    const err = root.querySelector<HTMLElement>(`[data-err="${c.key}"]`);
    if (!err) return;
    const on = Boolean(message);
    if (on) {
      err.innerHTML = ERR_ICON;
      err.append(document.createTextNode(message));
      invalid.add(c.key);
    } else {
      err.textContent = '';
      invalid.delete(c.key);
    }
    err.hidden = !on;
    c.inputs().forEach((el) => {
      if (on) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
      const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== err.id);
      if (on) ids.push(err.id);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    });
  }

  function validate(): boolean {
    const o = read();
    let first: Check | undefined;
    for (const c of checks) {
      const m = c.msg(o);
      setError(c, m);
      if (m && !first) first = c;
    }
    if (first) {
      const el = first.focus();
      el?.focus({ preventScroll: false });
      const group = el?.closest('[data-group]');
      if (group && !reduced) {
        gsap.fromTo(group, { x: 0 }, { keyframes: { x: [-12, 10, -7, 5, -2, 0] }, duration: 0.5, ease: 'power1.out', clearProps: 'x' });
      }
      return false;
    }
    return true;
  }

  function revalidate(t: Element) {
    if (!invalid.size) return;
    const c = checks.find((ch) => ch.inputs().includes(t as HTMLElement));
    if (!c || !invalid.has(c.key)) return;
    const m = c.msg(read());
    if (!m) setError(c, '');
    else if (c.key === 'email') setError(c, m); // message can change from "add" to "typo"
  }

  /* ------------------------------------------------------------------ */
  /* Copy + send                                                         */
  /* ------------------------------------------------------------------ */
  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      Object.assign(ta.style, { position: 'fixed', top: '0', left: '0', opacity: '0' });
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      ta.remove();
      return ok;
    }
  }

  const copyTimers = new WeakMap<HTMLElement, number>();
  $$<HTMLButtonElement>('[data-copy]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      if (!validate()) return;
      const ok = await copyText(orderText(read()));
      const status = btn.closest('.buy__actions')?.nextElementSibling as HTMLElement | null;
      const label = btn.querySelector<HTMLElement>('[data-copy-label]');
      if (ok) {
        if (label) label.textContent = 'Copied!';
        if (status) status.textContent = `Copied. Paste it into a new email to ${cfg.email}.`;
        jelly(btn, 1);
        const r = btn.getBoundingClientRect();
        sparks(r.left + r.width / 2, r.top, 6);
      } else {
        if (status) status.textContent = 'Your browser blocked copying. Open “Show my order” below and copy it from there.';
        showOrderText(true);
      }
      window.clearTimeout(copyTimers.get(btn));
      copyTimers.set(
        btn,
        window.setTimeout(() => {
          if (label) label.textContent = 'Copy order';
        }, 2600),
      );
    }),
  );

  /* Backup routes always carry the order as it is right now, even if it is edited after a failed send. */
  const mailLink = $<HTMLAnchorElement>('[data-mail]');
  function showOrderText(open = false) {
    const o = read();
    $('[data-order-text]').textContent = orderText(o);
    mailLink.href = mailto(o);
    if (open) $<HTMLDetailsElement>('.buy__details').open = true;
  }
  mailLink.addEventListener('click', (e) => {
    if (!validate()) {
      e.preventDefault();
      return;
    }
    showOrderText();
  });

  function celebrate(x: number, y: number) {
    if (reduced) return;
    sparks(x, y, 12);
    gsap.delayedCall(0.08, () => sparks(x, y, 10, 'var(--white)'));
    gsap.delayedCall(0.16, () => sparks(x, y, 9, 'var(--blue-soft)'));
    // happy spin: the keychain hops off the hook and twirls back
    gsap
      .timeline()
      .to(kc, { y: -26, duration: 0.25, ease: 'power2.out' })
      .to(kc, { rotationY: 360, duration: 0.8, ease: 'back.out(1.6)' }, '<')
      .to(kc, { y: 0, duration: 0.6, ease: 'bounce.out' }, '-=0.35')
      .set(kc, { rotationY: 0 });
    kick(90);
  }

  /** Announce to screen readers. Cleared first so the same words are read again next time. */
  function say(text: string) {
    live.textContent = '';
    window.setTimeout(() => (live.textContent = text), 60);
  }

  let sending = false;
  function setSending(on: boolean) {
    sending = on;
    // aria-disabled (not disabled) so keyboard focus stays on the button while it waits
    if (on) sendBtn.setAttribute('aria-disabled', 'true');
    else sendBtn.removeAttribute('aria-disabled');
    form.setAttribute('aria-busy', String(on));
    if (on) sendLabel.textContent = 'Sending…';
  }

  /** Post the order to FormSubmit. Resolves true only when it says the order was accepted. */
  async function post(o: Order): Promise<boolean> {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), SEND_TIMEOUT);
    try {
      const res = await fetch(cfg.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload(o)),
        signal: ctrl.signal,
      });
      if (!res.ok) return false;
      const data = await res.json().catch(() => null);
      return data?.success === true || data?.success === 'true';
    } catch {
      return false; // offline, blocked, or timed out
    } finally {
      window.clearTimeout(timer);
    }
  }

  function showSent(o: Order, from: { x: number; y: number }) {
    const first = o.name.split(/\s+/)[0];
    $('[data-done-lead]').textContent = `Thanks, ${first}! Your order is on its way to us.`;
    $('[data-done-summary]').textContent = summaryLine(o);
    $('[data-done-reach]').textContent = `Watch your inbox at ${o.email}.`;
    fail.hidden = true;
    form.hidden = true;
    done.hidden = false;
    sendLabel.textContent = 'Send order';
    ScrollTrigger.refresh();
    say(`Order sent. Thanks, ${first}!`);
    $('[data-done-title]').focus({ preventScroll: true });
    const order = $('.buy__order');
    if (order.getBoundingClientRect().top < 80) order.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    celebrate(from.x, from.y);
    if (!reduced) {
      gsap.from(done, { scale: 0.85, rotation: -2, opacity: 0, duration: 0.7, ease: EASE.pop, delay: 0.1 });
      gsap.from(done.querySelector('.buy__done-icon'), { y: -30, rotation: -40, duration: 0.9, ease: EASE.jelly, delay: 0.25 });
    }
  }

  function showFailed() {
    sendLabel.textContent = 'Try again';
    showOrderText();
    fail.hidden = false;
    ScrollTrigger.refresh();
    say('Your order didn’t send. Nothing is lost. You can try again, send it by email or copy it.');
    fail.focus({ preventScroll: true });
    fail.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
    if (!reduced) {
      gsap.fromTo(fail, { x: 0 }, { keyframes: { x: [-10, 8, -5, 3, 0] }, duration: 0.45, ease: 'power1.out', clearProps: 'x' });
      kick(-50);
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault(); // without JS the form posts itself to FormSubmit instead
    if (sending) return;
    if (!validate()) return;
    const o = read();
    setSending(true);
    fail.hidden = true;
    say('Sending your order…');
    kick(60);
    const ok = await post(o);
    const r = sendBtn.getBoundingClientRect();
    setSending(false);
    if (ok) showSent(o, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
    else showFailed();
  });

  /* "Order another": a fresh form that remembers who they are. */
  $('[data-another]').addEventListener('click', () => {
    picks('use').forEach((r) => (r.checked = false));
    details.value = '';
    noteInput.value = '';
    qtyInput.value = '1';
    root.querySelectorAll<HTMLElement>('[data-copy-status]').forEach((s) => (s.textContent = ''));
    setUse(undefined, false);
    update(false);
    done.hidden = true;
    form.hidden = false;
    ScrollTrigger.refresh();
    live.textContent = '';
    const firstUse = picks('use')[0];
    firstUse?.focus({ preventScroll: true });
    $('.buy__order').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  });

  /* ------------------------------------------------------------------ */
  /* Initial state: ?use=<id> preselects a function                      */
  /* ------------------------------------------------------------------ */
  const params = new URLSearchParams(location.search || location.hash.split('?')[1] || '');
  const wanted = params.get('use');
  if (wanted) {
    const r = picks('use').find((el) => el.dataset.id === wanted);
    if (r) r.checked = true;
  }
  showFace(currentFace);
  setColour(cfg.colours.find((c) => c.id === radio('colour')) ?? cfg.colours[0], false);
  setUse(cfg.uses.find((u) => u.id === radio('use')), false);
  lastQty = clampQty(Number(qtyInput.value));
  setMinis(lastQty, false);
  update(false);

  /* ------------------------------------------------------------------ */
  /* Entrance: the keychain gets hung on its hook                        */
  /* ------------------------------------------------------------------ */
  if (!reduced) {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: root.querySelector('.buy__panel'), start: 'top 75%', once: true },
    });
    tl.from(root.querySelector('.buy__panel'), { y: 70, scaleX: 0.97, scaleY: 1.02, transformOrigin: '50% 0%', duration: 0.8, ease: EASE.pop })
      .from(root.querySelector('.buy__rail'), { scaleX: 0, duration: 0.4, ease: EASE.pop }, '-=0.5')
      .from(root.querySelector('.buy__hook'), { yPercent: -60, opacity: 0, duration: 0.35, ease: 'power2.out' }, '-=0.2')
      .from(root.querySelector('.buy__spot'), { scale: 0.3, opacity: 0, duration: 0.6, ease: EASE.pop }, '<')
      .from(hang, { y: -140, opacity: 0, duration: 0.55, ease: 'bounce.out', onComplete: () => kick(110) }, '-=0.25')
      .from(price, { scale: 0.2, rotation: -60, opacity: 0, duration: 0.6, ease: 'back.out(3)' }, '-=0.1')
      .from(root.querySelectorAll('.buy__num'), { scale: 0, rotation: -90, duration: 0.5, stagger: 0.06, ease: EASE.pop }, '-=0.5');
  }
}
