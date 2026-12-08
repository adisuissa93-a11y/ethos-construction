/**
 * Rails: touch sliders for phones and tablets.
 *
 * A rail is a row of slides ([data-rail]) laid out by CSS alone: on the screens where it applies
 * it scrolls sideways with the browser's own momentum and snapping, and without JavaScript it is
 * still a working, swipeable row. This script adds what a reader needs to find their way:
 *
 * - a counter ("02 / 06"), a progress line, and previous/next buttons (44 px) under the rail;
 * - a little motion tied to the swipe itself: each photograph drifts inside its frame and the
 *   captions of slides moving off settle back (the --d / --ad custom properties, CSS does the rest);
 * - loading ahead: native lazy loading cannot see sideways in a scroller, so as a rail comes within
 *   a screen of the reader the next slide's photograph is fetched, and once they start swiping the
 *   next two, so a frame never slides in empty. Nothing is fetched for a rail far down the page.
 *
 * The enhancement is applied only while the rail actually scrolls sideways (its CSS media query
 * matches), and removed when it does not, so the same markup serves the desktop layout.
 * Reduced motion: no drift, and the buttons jump instead of gliding.
 */
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const pad = (n: number) => String(n).padStart(2, '0');

const ARROW = '<svg viewBox="0 0 24 12" width="22" height="11" aria-hidden="true" focusable="false"><path d="M0 6h22M17 1l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';

function eager(scope: Element) {
  scope.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => (img.loading = 'eager'));
}

function initRail(rail: HTMLElement) {
  // Slides are the rail's children, or the elements data-rail-slides names (a gallery's rows are
  // flattened by CSS, so its photographs are the slides). Widths may differ.
  const sel = rail.dataset.railSlides;
  const slides = (sel ? Array.from(rail.querySelectorAll<HTMLElement>(sel)) : (Array.from(rail.children) as HTMLElement[])).filter(Boolean);
  if (slides.length < 2) return;
  const items = slides.filter((s) => !s.hasAttribute('data-rail-extra')); // the counter counts these
  const label = rail.dataset.railLabel || 'Slides';
  // The carousel region: the rail itself, or a wrapper marked data-rail-region (a list keeps its
  // list role, and the region then holds the controls too).
  const region = rail.closest<HTMLElement>('[data-rail-region]') ?? rail;
  const motion = rail.hasAttribute('data-rail-motion');

  // Controls, built once and shown only while the rail is active.
  const bar = document.createElement('div');
  bar.className = 'rail-bar';
  if (rail.dataset.railBar === 'container') bar.classList.add('container'); // a full-bleed rail's controls keep the page's margins
  bar.hidden = true;
  bar.innerHTML = `
    <p class="rail-count num" aria-hidden="true"><span data-rail-current>01</span><span class="rail-count__of"> / ${pad(items.length)}</span></p>
    <span class="rail-progress" aria-hidden="true"><span></span></span>
    <button type="button" class="rail-btn rail-btn--prev" data-rail-prev><span class="visually-hidden">Previous</span>${ARROW}</button>
    <button type="button" class="rail-btn" data-rail-next><span class="visually-hidden">Next</span>${ARROW}</button>
    <p class="visually-hidden" aria-live="polite" data-rail-status></p>`;
  rail.after(bar);
  const current = bar.querySelector<HTMLElement>('[data-rail-current]')!;
  const status = bar.querySelector<HTMLElement>('[data-rail-status]')!;
  const prev = bar.querySelector<HTMLButtonElement>('[data-rail-prev]')!;
  const next = bar.querySelector<HTMLButtonElement>('[data-rail-next]')!;
  const progress = bar.querySelector<HTMLElement>('.rail-progress')!;
  progress.style.setProperty('--n', String(slides.length));

  let on = false;
  let active = -1;
  let frame = 0;
  let announced = false;
  let near = !('IntersectionObserver' in window); // within a screen of the reader
  let engaged = false; // the reader has swiped or used the buttons
  let shown = ''; // the slides on screen, as "first-last"

  // Positions are measured against the rail (it is the slides' offset parent), so they do not
  // change as it scrolls: pos[k] is the scroll position at which slide k rests.
  let pos: number[] = [];
  let widths: number[] = [];
  let lefts: number[] = [];
  let sizes: number[] = [];
  const measure = () => {
    const first = slides[0].offsetLeft;
    pos = slides.map((sl) => sl.offsetLeft - first);
    widths = slides.map((sl, k) => (k < slides.length - 1 ? slides[k + 1].offsetLeft - sl.offsetLeft : sl.offsetWidth));
    lefts = slides.map((sl) => sl.offsetLeft);
    sizes = slides.map((sl) => sl.offsetWidth);
  };

  // Photographs to fetch: the slides on screen, and once the reader is swiping, the next one too.
  const loadAhead = () => {
    if (!on || !(near || engaged) || !shown) return;
    const [from, last] = shown.split('-').map(Number);
    const to = Math.min(slides.length - 1, last + (engaged ? 1 : 0));
    for (let k = from; k <= to; k++) eager(slides[k]);
  };

  const render = () => {
    frame = 0;
    if (!on) return;
    const max = Math.max(1, rail.scrollWidth - rail.clientWidth);
    const x = rail.scrollLeft;
    const p = Math.min(1, Math.max(0, x / max));
    progress.style.setProperty('--p', p.toFixed(4));
    // The current slide is the one resting nearest the scroll position; at the far end the last
    // slides cannot reach their resting position, so the last counts as current there.
    let i = 0;
    pos.forEach((at, k) => {
      if (Math.abs(at - x) < Math.abs(pos[i] - x)) i = k;
    });
    let a = -1;
    let b = -1;
    lefts.forEach((l, k) => {
      if (l - x < rail.clientWidth - 1 && l - x + sizes[k] > 1) {
        if (a < 0) a = k;
        b = k;
      }
    });
    if (`${a}-${b}` !== shown && a >= 0) {
      shown = `${a}-${b}`;
      loadAhead();
    }
    if (p > 0.995) i = slides.length - 1;
    if (motion && !reduced.matches) {
      slides.forEach((sl, k) => {
        const d = Math.max(-1.5, Math.min(1.5, (pos[k] - x) / (widths[k] || 1)));
        sl.style.setProperty('--d', d.toFixed(3));
        sl.style.setProperty('--ad', Math.abs(d).toFixed(3));
      });
    }
    if (i !== active) {
      active = i;
      const shown = Math.min(i, items.length - 1);
      current.textContent = pad(shown + 1);
      slides.forEach((sl, k) => sl.classList.toggle('is-current', k === i));
      if (announced) status.textContent = `${label}: ${shown + 1} of ${items.length}`;
    }
    prev.disabled = x <= 2;
    next.disabled = x >= max - 2;
  };
  const request = () => {
    if (!frame) frame = requestAnimationFrame(render);
  };

  const go = (dir: number) => {
    announced = true;
    engaged = true;
    measure();
    const target = Math.max(0, Math.min(slides.length - 1, active + dir));
    rail.scrollTo({ left: pos[target], behavior: reduced.matches ? 'auto' : 'smooth' });
  };
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  rail.addEventListener(
    'scroll',
    () => {
      if (!engaged && rail.scrollLeft > 8) {
        engaged = true;
        loadAhead();
      }
      request();
    },
    { passive: true },
  );
  rail.addEventListener('pointerdown', () => (announced = true), { passive: true });

  // The next slide is fetched when the rail comes within a screen or so (vertically).
  if (!near) {
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near = true;
        io.disconnect();
        loadAhead();
      },
      { rootMargin: '100% 0px 100% 0px' },
    );
    io.observe(rail);
  }

  const sync = () => {
    const scrolls = getComputedStyle(rail).overflowX !== 'visible' && rail.scrollWidth > rail.clientWidth + 4;
    if (scrolls === on) {
      if (on) {
        measure();
        request();
      }
      return;
    }
    on = scrolls;
    bar.hidden = !on;
    rail.classList.toggle('is-rail', on);
    if (on) {
      region.setAttribute('role', 'region');
      region.setAttribute('aria-roledescription', 'carousel');
      region.setAttribute('aria-label', label);
      active = -1;
      shown = '';
      measure();
      render();
    } else {
      ['role', 'aria-roledescription', 'aria-label'].forEach((a) => region.removeAttribute(a));
      slides.forEach((sl) => {
        sl.style.removeProperty('--d');
        sl.style.removeProperty('--ad');
        sl.classList.remove('is-current');
      });
    }
  };
  window.addEventListener('resize', sync, { passive: true });
  window.addEventListener('load', sync);
  window.addEventListener('pageshow', sync);
  sync();
}

document.querySelectorAll<HTMLElement>('[data-rail]').forEach((rail) => {
  try {
    initRail(rail);
  } catch {
    /* the rail still scrolls natively */
  }
});

export {};
