/**
 * "Talk to us" panel and floating button (src/components/TalkToUs.astro).
 *
 * Any [data-ttu-open] link (the floating button, the header button) opens the panel as a modal
 * dialog: focus moves into it, the page behind is inert and does not scroll, Escape, the close
 * button or a tap outside the sheet closes it, and focus returns to the button that opened it.
 * "Request a Call Back" closes the panel and takes the reader to the enquiry form on the same
 * page, with the cursor in its first field.
 *
 * The floating button steps aside while an enquiry form is on screen, and while one of the
 * page's own controls passes beneath it. It folds to its speech mark while the reader scrolls
 * down, and unfolds when they scroll up.
 */
const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const dialog = document.querySelector<HTMLDialogElement>('[data-ttu]');
const float = document.querySelector<HTMLElement>('[data-ttu-float]');
const DURATION = 520;

if (dialog && typeof dialog.showModal === 'function') {
  let opener: HTMLElement | null = null;
  let timer = 0;

  const open = (from: HTMLElement | null) => {
    if (dialog.open) return;
    window.clearTimeout(timer);
    opener = from;
    dialog.showModal();
    root.classList.add('ttu-open');
    root.style.overflow = 'hidden';
    requestAnimationFrame(() => requestAnimationFrame(() => dialog.classList.add('is-open')));
    dialog.querySelector<HTMLElement>('[data-ttu-close]')?.focus({ preventScroll: true });
  };

  const close = (then?: () => void) => {
    if (!dialog.open) return;
    dialog.classList.remove('is-open');
    root.classList.remove('ttu-open');
    const finish = () => {
      dialog.close();
      root.style.overflow = '';
      if (then) then();
      else opener?.focus({ preventScroll: true });
    };
    if (reduced.matches) finish();
    else timer = window.setTimeout(finish, DURATION);
  };

  document.querySelectorAll<HTMLElement>('[data-ttu-open]').forEach((a) => {
    a.setAttribute('aria-haspopup', 'dialog'); // only once it opens one (without JavaScript it is a link)
    a.addEventListener('click', (e) => {
      // a modified click (new tab, new window) still follows the link to the contact page
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      open(a);
    });
  });
  dialog.querySelector('[data-ttu-close]')?.addEventListener('click', () => close());
  // Escape: animate out instead of the dialog's abrupt default.
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  // A tap on the dimmed page (the dialog itself, outside the sheet) closes it.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) close();
  });
  // Tab and Shift+Tab go round the panel's controls rather than out to the browser.
  dialog.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const items = Array.from(dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'));
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
  // The call back request: on this page, close and go to the form.
  dialog.querySelector<HTMLAnchorElement>('[data-ttu-form]')?.addEventListener('click', (e) => {
    const href = (e.currentTarget as HTMLAnchorElement).getAttribute('href') || '';
    if (!href.startsWith('#')) return; // another page: an ordinary link
    const form = document.querySelector<HTMLElement>(href);
    if (!form) return;
    e.preventDefault();
    close(() => {
      form.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
      form.querySelector<HTMLElement>('input:not([type="hidden"]):not([tabindex="-1"]), textarea')?.focus({ preventScroll: true });
    });
  });
}

// The floating button steps aside while an enquiry form is on screen (the reader is already where
// it leads), and while one of the page's own controls passes beneath it: a slider's or the
// testimonials' buttons, the craft panels' switch, the footer links, the hero's link. A second
// observer watches only the box the button occupies.
const AVOID = '.rail-bar, .t-buttons, [data-craft-pick], #footer-nav, .hero__cta, [data-float-avoid]';
if (float && 'IntersectionObserver' in window) {
  const forms = new Set<Element>();
  const below = new Set<Element>();
  const update = () => float.classList.toggle('is-away', forms.size > 0 || below.size > 0);
  const track = (set: Set<Element>) => (entries: IntersectionObserverEntry[]) => {
    entries.forEach((e) => (e.isIntersecting ? set.add(e.target) : set.delete(e.target)));
    update();
  };
  const formIo = new IntersectionObserver(track(forms), { threshold: 0, rootMargin: '0px 0px -60px 0px' });
  document.querySelectorAll('form[data-enquiry-form]').forEach((f) => formIo.observe(f));

  let stripIo: IntersectionObserver | null = null;
  let stripFor = '';
  const watchStrip = (force = false) => {
    // The watched box is the button's own, with a margin. (offset* ignore the translate it
    // moves by while hidden; at 1100 px and over it is not shown and there is nothing to watch.)
    const w = window.innerWidth;
    const h = window.innerHeight;
    const key = `${w}x${Math.round(h / 40)}`; // the toolbar showing or hiding is not worth a rebuild
    if (!force && stripIo && key === stripFor) return;
    stripFor = key;
    stripIo?.disconnect();
    stripIo = null;
    below.clear();
    update();
    if (!float.offsetWidth) return;
    const m = 14;
    const top = Math.max(0, float.offsetTop - m);
    const left = Math.max(0, float.offsetLeft - m);
    const right = Math.max(0, w - (float.offsetLeft + float.offsetWidth) - m);
    stripIo = new IntersectionObserver(track(below), { threshold: 0, rootMargin: `${-top}px ${-right}px 0px ${-left}px` });
    document.querySelectorAll(AVOID).forEach((el) => stripIo!.observe(el));
  };
  // Folding: scrolling down (past the first screenful's top) folds the button to its speech
  // mark; scrolling up or returning to the top unfolds it. Small movements are ignored.
  let lastY = window.scrollY;
  let ticking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const y = window.scrollY;
        if (y < 160) float.classList.remove('is-compact');
        else if (Math.abs(y - lastY) >= 8) float.classList.toggle('is-compact', y > lastY);
        else return;
        lastY = y;
      });
    },
    { passive: true },
  );

  // Rails build their controls as they start, so the full list is only known once the page has
  // loaded.
  window.addEventListener('load', () => watchStrip(true));
  window.addEventListener('resize', () => watchStrip(), { passive: true });
  if (document.readyState === 'complete') watchStrip(true);
}

export {};
