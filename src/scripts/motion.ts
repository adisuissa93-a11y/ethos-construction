/**
 * Motion system (one module for the whole site; the opening sequence and the project
 * showcase build on the same primitives and easing).
 *
 * - Image loading: photographs behind closed frames are fetched a screen ahead (see below).
 * - Reveals: [data-aperture] frames open, [data-lines] headings rise line by line,
 *   [data-rule] hairlines draw, [data-reveal] copy comes up in opacity. Content is only
 *   hidden while html.js is set and html.no-reveal is not; any failure adds no-reveal so
 *   everything shows; anything scrolled past is shown at once. Reduced motion: no reveals at
 *   all (handled in CSS).
 * - Header: transparent over each page's opening, a solid band after it.
 * - Parallax: at most ±3.5% on [data-parallax] images, desktop fine pointers only.
 * - Cross-document view transitions: names the clicked project image so it can grow into
 *   the next page's opening photograph.
 */
import { revealLines } from './lines';

const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ------------------------------------------------------------ image loading
   Native lazy loading cannot see an image inside a closed aperture (or behind the showcase's
   stacked frames): the clip makes it zero-sized, so it would only start downloading as the frame
   opened, and the frame would open onto an empty panel. These images are therefore fetched by
   watching an unclipped box around them, about a screen and a fifth ahead in either direction.
   [data-preload-group] loads every image inside it at once (the showcase's three photographs);
   [data-preload="idle"] loads as soon as the page is idle (the next project on a project page). */
const lazyImgs = (scope: ParentNode) => Array.from(scope.querySelectorAll<HTMLImageElement>('img[loading="lazy"]'));
const load = (img: HTMLImageElement) => {
  // An image with no box is in a layout this screen does not show (the desktop showcase on a
  // phone, which has its own slider): leave it to native lazy loading, which never fetches it.
  if (!img.getClientRects().length) return;
  // A slider that is active (src/scripts/rail.ts) fetches its own photographs as the reader swipes.
  if (img.closest('.is-rail')) return;
  if (img.loading === 'lazy') img.loading = 'eager';
};

function initPreload() {
  if (!('IntersectionObserver' in window)) return;
  const targets = new Map<Element, HTMLImageElement[]>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        (targets.get(entry.target) ?? []).forEach(load);
        targets.delete(entry.target);
      }
    },
    { rootMargin: '120% 0px 120% 0px', threshold: 0 },
  );
  const add = (box: Element | null, imgs: HTMLImageElement[]) => {
    if (!box || !imgs.length) return;
    const list = targets.get(box);
    if (list) list.push(...imgs);
    else {
      targets.set(box, [...imgs]);
      io.observe(box);
    }
  };
  const grouped = new Set<HTMLImageElement>();
  const groups: [HTMLElement, HTMLImageElement[]][] = [];
  document.querySelectorAll<HTMLElement>('[data-preload-group]').forEach((g) => {
    const imgs = lazyImgs(g);
    imgs.forEach((i) => grouped.add(i));
    groups.push([g, imgs]);
  });
  // A group (the showcase's three photographs, about 380 KB) waits for the page's load event: with
  // a short introduction it is already "near" on arrival, and fetching it then would compete with
  // the hero photograph and the fonts.
  const watchGroups = () => groups.forEach(([g, imgs]) => add(g, imgs));
  if (document.readyState === 'complete') watchGroups();
  else window.addEventListener('load', watchGroups, { once: true });
  document.querySelectorAll<HTMLElement>('[data-aperture]').forEach((a) => {
    add(a.parentElement, lazyImgs(a).filter((i) => !grouped.has(i)));
  });
  const idle = lazyImgs(document).filter((i) => i.closest('[data-preload="idle"]'));
  if (idle.length) {
    const go = () => idle.forEach(load);
    // Safari has no requestIdleCallback: fall back to a short delay after load.
    const later = () => (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 1200));
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later, { once: true });
  }
}

/* ------------------------------------------------------------ reveals */
function initReveals() {
  const selector = '[data-aperture], [data-lines], [data-rule], [data-reveal]';
  const els = Array.from(document.querySelectorAll<HTMLElement>(selector));
  if (reduced.matches || !('IntersectionObserver' in window)) {
    root.classList.add('no-reveal');
    return;
  }
  try {
    // A frame opens once its photograph is there (at most 450 ms of waiting), never onto an
    // empty panel.
    const imageReady = (el: HTMLElement): Promise<void> => {
      const img = el.hasAttribute('data-aperture') ? el.querySelector('img') : null;
      if (!img || (img.complete && img.naturalWidth > 0)) return Promise.resolve();
      load(img);
      return new Promise((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        window.setTimeout(done, 450);
      });
    };
    const show = (el: HTMLElement, instant: boolean) => {
      if (instant) {
        // Already scrolled past: show it as it is, with no motion the reader would not see.
        el.classList.add('is-instant', 'is-split', 'is-in');
        requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('is-instant')));
      } else if (el.hasAttribute('data-lines')) revealLines(el);
      else el.classList.add('is-in');
    };
    const safely = (el: HTMLElement, instant: boolean) => {
      try {
        show(el, instant);
      } catch {
        el.classList.add('is-split', 'is-in');
      }
    };
    // A closed aperture is clipped to nothing, and Chrome applies a target's own clip-path when
    // computing intersections, so it would never count as visible. Apertures are therefore
    // watched through their (unclipped) parent box; everything else is watched directly.
    const targets = new Map<Element, HTMLElement[]>();
    const release = (target: Element, instant: boolean) => {
      const list = targets.get(target);
      if (!list) return;
      targets.delete(target);
      io.unobserve(target);
      for (const el of list) {
        if (instant) safely(el, true);
        else imageReady(el).then(() => safely(el, false));
      }
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) release(entry.target, false);
          else if (entry.boundingClientRect.bottom <= 0) release(entry.target, true);
        }
      },
      { rootMargin: '0px 0px -2% 0px', threshold: 0 },
    );
    // While the opening sequence plays, the hero belongs to it (src/scripts/intro.ts).
    const introOn = root.classList.contains('intro-on');
    for (const el of els) {
      if (introOn && el.closest('[data-intro-managed]')) continue;
      const target = el.hasAttribute('data-aperture') && el.parentElement ? el.parentElement : el;
      const list = targets.get(target);
      if (list) list.push(el);
      else {
        targets.set(target, [el]);
        io.observe(target);
      }
    }
    // A jump (End key, a link to an anchor, a fast fling) can carry content from below the
    // screen to above it without it ever intersecting; nothing above the screen stays hidden.
    let queued = false;
    const sweep = () => {
      queued = false;
      for (const target of Array.from(targets.keys())) {
        if (target.getBoundingClientRect().bottom <= 0) release(target, true);
      }
    };
    window.addEventListener(
      'scroll',
      () => {
        if (!queued) {
          queued = true;
          window.setTimeout(sweep, 100);
        }
      },
      { passive: true },
    );
    window.addEventListener('pageshow', sweep);
    root.classList.add('reveal-ready');
  } catch {
    root.classList.add('no-reveal');
  }
}

/* ------------------------------------------------------------ header */
function initHeader() {
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!header) return;
  const opening = document.querySelector<HTMLElement>('[data-opening]');
  let threshold = 8;
  // Solid from the moment the opening's headline would slide under the header (or the opening
  // ends, whichever comes first), so the navigation never sits on top of large type.
  const measure = () => {
    if (!opening) {
      threshold = 8;
      return;
    }
    const end = opening.offsetTop + opening.offsetHeight - header.offsetHeight - 1;
    const heading = opening.querySelector<HTMLElement>('h1');
    const headingTop = heading ? heading.getBoundingClientRect().top + window.scrollY - header.offsetHeight - 12 : end;
    threshold = Math.max(8, Math.min(end, headingTop));
  };
  let ticking = false;
  const update = () => {
    header.classList.toggle('is-solid', window.scrollY > threshold);
    ticking = false;
  };
  measure();
  update();
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  window.addEventListener('resize', () => {
    measure();
    update();
  }, { passive: true });
}

/* ------------------------------------------------------------ parallax */
function initParallax() {
  const allowed = window.matchMedia('(pointer: fine) and (min-width: 1024px)');
  const imgs = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
  if (!imgs.length) return;
  let ticking = false;
  const update = () => {
    ticking = false;
    const on = allowed.matches && !reduced.matches;
    const vh = window.innerHeight;
    for (const img of imgs) {
      if (!on) {
        img.style.removeProperty('--py');
        continue;
      }
      const frame = (img.closest('.media') ?? img.parentElement!).getBoundingClientRect();
      if (frame.bottom < 0 || frame.top > vh) continue;
      const progress = (frame.top + frame.height / 2 - vh / 2) / (vh / 2 + frame.height / 2); // -1 … 1
      const shift = Math.max(-1, Math.min(1, progress)) * frame.height * 0.035;
      img.style.setProperty('--py', `${(-shift).toFixed(1)}px`);
    }
  };
  const request = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  update();
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request, { passive: true });
  allowed.addEventListener('change', request);
  reduced.addEventListener('change', request);
}

/* ------------------------------------------------------------ view transitions
   The project image the reader clicks is named "project-image" on the outgoing page; the
   project page's opening photograph carries the same name (see its CSS), so the browser can
   grow one into the other. Only images on screen take part; anything else navigates normally. */
function initViewTransitions() {
  if (!('onpageswap' in window)) return;
  window.addEventListener('pageswap', (e: Event) => {
    const ev = e as Event & { viewTransition?: unknown; activation?: { entry?: { url: string } } };
    if (!ev.viewTransition || !ev.activation?.entry) return;
    const target = new URL(ev.activation.entry.url);
    if (!target.pathname.startsWith('/portfolio/')) return;
    const vh = window.innerHeight;
    const candidates = Array.from(document.querySelectorAll<HTMLElement>(`[data-vt-project="${target.pathname}"]`));
    const visible = candidates.find((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < vh && r.width > 0 && getComputedStyle(el).visibility !== 'hidden';
    });
    // The opening photograph on this page must not keep the shared name at the same time.
    document.querySelectorAll<HTMLElement>('[data-vt-self]').forEach((el) => (el.style.viewTransitionName = 'none'));
    if (visible) visible.style.viewTransitionName = 'project-image';
  });
  // Coming back with the browser's Back button restores this page: clear the temporary names.
  window.addEventListener('pageshow', () => {
    document.querySelectorAll<HTMLElement>('[data-vt-project], [data-vt-self]').forEach((el) => el.style.removeProperty('view-transition-name'));
  });
}

initPreload();
initReveals();
initHeader();
initParallax();
initViewTransitions();

export {};
