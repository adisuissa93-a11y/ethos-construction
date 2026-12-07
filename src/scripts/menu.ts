/**
 * Mobile menu: a disclosure panel with focus containment, Escape to close,
 * scroll lock and focus restoration to the toggle.
 */
const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const panel = document.querySelector<HTMLElement>('[data-menu-panel]');
const label = document.querySelector<HTMLElement>('[data-menu-label]');
const DURATION = 640; // matches the panel's clip-path transition
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

if (toggle && panel) {
  let open = false;
  let closeTimer = 0;

  const focusables = () =>
    [toggle, ...panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')].filter((el) => el.offsetParent !== null || el === toggle);

  const setOpen = (next: boolean, restoreFocus = true) => {
    if (next === open) return;
    open = next;
    window.clearTimeout(closeTimer);
    toggle.setAttribute('aria-expanded', String(open));
    if (label) label.textContent = open ? 'Close' : 'Menu';
    document.documentElement.style.overflow = open ? 'hidden' : '';
    document.documentElement.classList.toggle('menu-open', open);
    if (open) {
      panel.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('is-open')));
      panel.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
    } else {
      panel.classList.remove('is-open');
      closeTimer = window.setTimeout(() => (panel.hidden = true), reduced.matches ? 0 : DURATION);
      if (restoreFocus) toggle.focus({ preventScroll: true });
    }
  };

  toggle.addEventListener('click', () => setOpen(!open));

  document.addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      return;
    }
    if (e.key === 'Tab') {
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Close when a link inside the panel is followed (including same-page anchors).
  panel.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) setOpen(false, false);
  });

  // Leaving the mobile breakpoint with the menu open should not leave the page locked.
  window.matchMedia('(min-width: 1100px)').addEventListener('change', (e) => {
    if (e.matches) setOpen(false, false);
  });
}

export {};
