/**
 * Motion system (one module for the whole site; the opening sequence and the project
 * showcase build on the same primitives and easing).
 *
 * - Reveals: [data-aperture] frames open, [data-lines] headings rise line by line,
 *   [data-rule] hairlines draw, [data-reveal] copy comes up in opacity. Content is only
 *   hidden while html.js is set and html.no-reveal is not; any failure adds no-reveal so
 *   everything shows. Reduced motion: no reveals at all (handled in CSS).
 * - Header: transparent over each page's opening, a solid band after it.
 * - Parallax: at most ±3.5% on [data-parallax] images, desktop fine pointers only.
 * - Cross-document view transitions: names the clicked project image so it can grow into
 *   the next page's opening photograph.
 */
import { revealLines } from './lines';

const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ------------------------------------------------------------ reveals */
function initReveals() {
  const selector = '[data-aperture], [data-lines], [data-rule], [data-reveal]';
  const els = Array.from(document.querySelectorAll<HTMLElement>(selector));
  if (reduced.matches || !('IntersectionObserver' in window)) {
    root.classList.add('no-reveal');
    return;
  }
  try {
    const show = (el: HTMLElement) => {
      if (el.hasAttribute('data-lines')) revealLines(el);
      else el.classList.add('is-in');
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            show(entry.target as HTMLElement);
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.01 },
    );
    // Elements managed by the opening sequence are revealed by it, not here.
    // While the opening sequence plays, the hero belongs to it (src/scripts/intro.ts).
    const introOn = root.classList.contains('intro-on');
    els.filter((el) => !(introOn && el.closest('[data-intro-managed]'))).forEach((el) => io.observe(el));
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
  const measure = () => {
    threshold = opening ? Math.max(8, opening.offsetTop + opening.offsetHeight - header.offsetHeight - 1) : 8;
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

initReveals();
initHeader();
initParallax();
initViewTransitions();

export {};
