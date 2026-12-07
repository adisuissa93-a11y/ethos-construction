/**
 * Project showcase (homepage). On large screens the three featured projects share one sticky
 * image stage: as the reader scrolls normally through a short segment (about 250vh), each next
 * photograph opens from a central vertical slit (the same aperture as the opening sequence),
 * while the outgoing one eases back. Title, place, value, counter and link change with it.
 *
 * Everything is derived from the scroll position (no timers, no snapping, no wheel capture),
 * so fast scrolling, Back navigation and resizing can never leave image and label mismatched.
 * The index buttons scroll to a project's resting position. Inactive items are inert, so only
 * the active project's link is in the tab order.
 *
 * Below 1024px wide or 600px tall, with reduced motion, or without JavaScript, the same markup
 * is a normal vertical sequence.
 */
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const large = window.matchMedia('(min-width: 1024px) and (min-height: 600px)');

const DWELL = 0.14; // share of the travel each project rests
const MOVE = (1 - 3 * DWELL) / 2; // share of the travel each transition takes

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

for (const section of document.querySelectorAll<HTMLElement>('[data-showcase]')) {
  const items = Array.from(section.querySelectorAll<HTMLElement>('[data-showcase-item]'));
  const figures = items.map((it) => it.querySelector<HTMLElement>('[data-showcase-figure]')!);
  const images = figures.map((f) => f.querySelector<HTMLImageElement>('img'));
  const index = section.querySelector<HTMLElement>('[data-showcase-index]');
  const buttons = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-showcase-go]'));
  const n = items.length;
  if (n < 2) continue;

  let on = false;
  let active = -1;
  let start = 0;
  let travel = 1;
  let frame = 0;

  const setActive = (a: number) => {
    if (a === active) return;
    active = a;
    items.forEach((it, i) => {
      const is = i === a;
      it.classList.toggle('is-active', is);
      it.toggleAttribute('inert', !is);
    });
    buttons.forEach((b, i) => (i === a ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
  };

  const measure = () => {
    const rect = section.getBoundingClientRect();
    start = rect.top + window.scrollY;
    travel = Math.max(1, section.offsetHeight - window.innerHeight);
  };

  const render = () => {
    frame = 0;
    if (!on) return;
    const p = clamp((window.scrollY - start) / travel);
    // e[k]: how far the opening of project k has progressed (0 closed, 1 fully open).
    const e = items.map((_, k) => (k === 0 ? 1 : easeInOut(clamp((p - (k * DWELL + (k - 1) * MOVE)) / MOVE))));
    let current = 0;
    for (let k = 0; k < n; k++) {
      const out = k < n - 1 ? e[k + 1] : 0; // how far the next project has covered this one
      if (k > 0) {
        const open = 50 * (1 - e[k]);
        figures[k].style.clipPath = `inset(0 ${open.toFixed(3)}% 0 ${open.toFixed(3)}%)`;
        if (e[k] >= 0.5) current = k;
      }
      // Incoming photographs settle from 1.14; outgoing ones ease back (to 1.06) and darken.
      const scale = (k === 0 ? 1 : 1.14 - 0.14 * e[k]) * (1 + 0.06 * out);
      images[k]?.style.setProperty('transform', `scale(${scale.toFixed(4)})`);
      figures[k].style.setProperty('--out', out.toFixed(4));
    }
    setActive(current);
  };

  const request = () => {
    if (!frame) frame = requestAnimationFrame(render);
  };

  const enable = () => {
    on = true;
    section.classList.add('is-stage');
    if (index) index.hidden = false;
    measure();
    active = -1;
    render();
  };

  const disable = () => {
    on = false;
    section.classList.remove('is-stage');
    if (index) index.hidden = true;
    items.forEach((it) => {
      it.classList.remove('is-active');
      it.removeAttribute('inert');
    });
    figures.forEach((f) => {
      f.style.removeProperty('clip-path');
      f.style.removeProperty('--out');
    });
    images.forEach((img) => img?.style.removeProperty('transform'));
    active = -1;
  };

  const sync = () => (large.matches && !reduced.matches ? (on ? (measure(), request()) : enable()) : on && disable());

  buttons.forEach((b, i) =>
    b.addEventListener('click', () => {
      measure();
      // Rest positions: the start, then the middle of each later project's dwell.
      const target = i === 0 ? 0 : i * DWELL + i * MOVE + DWELL / 2;
      window.scrollTo({ top: start + target * travel + (i === 0 ? 2 : 0), behavior: reduced.matches ? 'auto' : 'smooth' });
    }),
  );

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', () => sync(), { passive: true });
  large.addEventListener('change', sync);
  reduced.addEventListener('change', sync);
  // Images above can change height as they load; keep the segment's position exact.
  window.addEventListener('load', () => on && (measure(), request()));
  window.addEventListener('pageshow', () => on && (measure(), request()));
  sync();
}

export {};
