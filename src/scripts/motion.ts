/**
 * Motion system.
 * - Reveals: [data-reveal] elements fade/rise once as they approach the viewport.
 *   Content is only hidden after the observer is running (html.reveal-ready), anything
 *   already on screen is marked visible first (no flash), and any failure leaves all
 *   content visible. Reduced motion: no reveals at all.
 * - Header: compact state after scrolling (transform/colour only, no layout change).
 * - Parallax: at most ±4% on [data-parallax] images, desktop pointer devices only.
 */
const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

function initReveals() {
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (!els.length || reduced.matches || !('IntersectionObserver' in window)) return;
  try {
    const vh = window.innerHeight;
    for (const el of els) {
      if (el.getBoundingClientRect().top < vh * 0.92) el.classList.add('is-in');
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.01 },
    );
    els.filter((el) => !el.classList.contains('is-in')).forEach((el) => io.observe(el));
    root.classList.add('reveal-ready');
  } catch {
    root.classList.remove('reveal-ready');
  }
}

function initHeader() {
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!header) return;
  let ticking = false;
  const update = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
    ticking = false;
  };
  update();
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
}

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

initReveals();
initHeader();
initParallax();

export {};
