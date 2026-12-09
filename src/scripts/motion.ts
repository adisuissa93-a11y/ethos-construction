/**
 * Motion system (one module for the whole site; the opening sequence and the sliders build on
 * the same primitives and easing).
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
// Inner pages (everything but the homepage, see Base.astro) reveal a little earlier and never
// animate content a reader has jumped to; the approved homepage keeps its own timing.
const inner = root.dataset.page === 'inner';

/* ------------------------------------------------------------ image loading
   Native lazy loading cannot see an image inside a closed aperture: the clip makes it
   zero-sized, so it would only start downloading as the frame opened, and the frame would open
   onto an empty panel. These images are therefore fetched by
   watching an unclipped box around them, about a screen and a fifth ahead in either direction.
   [data-preload="idle"] loads as soon as the page is idle (the next project on a project page). */
const lazyImgs = (scope: ParentNode) => Array.from(scope.querySelectorAll<HTMLImageElement>('img[loading="lazy"]'));
const load = (img: HTMLImageElement) => {
  // An image with no box is in a layout this screen does not show: leave it to native lazy
  // loading, which never fetches it.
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
  document.querySelectorAll<HTMLElement>('[data-aperture]').forEach((a) => {
    add(a.parentElement, lazyImgs(a));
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
    // empty panel. On inner pages, a frame already on screen while the page is still loading
    // (the first photographs under a compact opening) may wait a little longer for it.
    const imageReady = (el: HTMLElement): Promise<void> => {
      const img = el.hasAttribute('data-aperture') ? el.querySelector('img') : null;
      if (!img || (img.complete && img.naturalWidth > 0)) return Promise.resolve();
      load(img);
      return new Promise((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        window.setTimeout(done, inner && document.readyState !== 'complete' ? 1200 : 450);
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
    // A slide beyond the visible width of its slider (src/scripts/rail.ts) has not been passed,
    // even once the slider is above the screen: it opens as it is swiped or dragged into view.
    const aside = (target: Element) => {
      const rail = target.closest('.is-rail');
      if (!rail) return false;
      const r = rail.getBoundingClientRect();
      const b = target.getBoundingClientRect();
      return b.right <= r.left + 1 || b.left >= r.right - 1;
    };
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
    // Inner pages: arriving at an anchor (a link to #section, or a page opened at one) shows
    // what is there at once rather than animating it in while the reader looks for it.
    let jumpUntil = 0;
    const jumping = () => inner && performance.now() < jumpUntil;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) release(entry.target, jumping());
          else if (entry.boundingClientRect.bottom <= 0 && !aside(entry.target)) release(entry.target, true);
        }
      },
      // Inner pages start a reveal just before it enters, so nothing waits on screen half shown.
      { rootMargin: inner ? '0px 0px 6% 0px' : '0px 0px -2% 0px', threshold: 0 },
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
        if (target.getBoundingClientRect().bottom <= 0 && !aside(target)) release(target, true);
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
    if (inner) {
      // Everything on screen (and above it) after a jump is shown as it is.
      const settle = () => {
        const vh = window.innerHeight;
        for (const target of Array.from(targets.keys())) {
          const r = target.getBoundingClientRect();
          if (r.top < vh && !aside(target)) release(target, true);
        }
      };
      const jump = () => {
        jumpUntil = performance.now() + 1600;
        // after the browser (and any smooth scroll) has moved
        window.setTimeout(settle, 60);
        window.setTimeout(settle, 700);
      };
      if (location.hash.length > 1) {
        jump();
        window.addEventListener('load', () => window.setTimeout(settle, 0), { once: true });
      }
      window.addEventListener('hashchange', jump);
      document.addEventListener(
        'click',
        (e) => {
          const a = (e.target as Element | null)?.closest?.('a[href*="#"]') as HTMLAnchorElement | null;
          if (a && a.hash.length > 1 && a.pathname === location.pathname) jump();
        },
        true,
      );
      // Coming back (Back button, restored scroll): what is on screen is already there.
      window.addEventListener('pageshow', (e) => {
        if ((e as PageTransitionEvent).persisted || window.scrollY > 0) settle();
      });
    }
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
