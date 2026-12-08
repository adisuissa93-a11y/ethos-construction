/**
 * Construction and Joinery panels (homepage).
 *
 * From 960 px the two panels sit side by side, each with its title, link and text, and respond
 * to hover and focus (CSS only); a tap on a touch screen simply follows the link. Below 960 px
 * there is no room for both, so they work as a split screen instead: one panel is open (wide,
 * with its title, link and text), the other is a narrow strip that opens when tapped, or when
 * the reader swipes across the panels. The open panel's title is a normal link to its service
 * page. Without JavaScript the panels are stacked, each with its own text.
 */
const split = window.matchMedia('(max-width: 959px)');

document.querySelectorAll<HTMLElement>('[data-craft]').forEach((section) => {
  const panels = Array.from(section.querySelectorAll<HTMLElement>('[data-craft-panel]'));
  const picks = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-craft-pick]'));
  const texts = panels.map((_, i) => section.querySelector<HTMLElement>(`#craft-text-${i + 1}`));
  const box = section.querySelector<HTMLElement>('[data-craft-panels]');
  if (panels.length < 2 || !box) return;

  let active = 1;
  const set = (n: number, moveFocus = false) => {
    active = n;
    section.dataset.active = String(n);
    panels.forEach((p, i) => p.classList.toggle('is-active', i + 1 === n));
    texts.forEach((t, i) => t?.classList.toggle('is-active', i + 1 === n));
    picks.forEach((b, i) => {
      b.setAttribute('aria-expanded', String(i + 1 === n));
      b.hidden = !split.matches || i + 1 === n;
    });
    if (moveFocus) panels[n - 1].querySelector<HTMLElement>('.craft__link')?.focus({ preventScroll: true });
  };

  picks.forEach((b) => b.addEventListener('click', () => set(Number(b.dataset.craftPick), b === document.activeElement)));

  // A horizontal swipe across the panels opens the other one.
  let x0 = 0;
  let y0 = 0;
  box.addEventListener('pointerdown', (e) => ((x0 = e.clientX), (y0 = e.clientY)), { passive: true });
  box.addEventListener(
    'pointerup',
    (e) => {
      if (!split.matches) return;
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      const n = dx < 0 ? Math.min(panels.length, active + 1) : Math.max(1, active - 1);
      if (n !== active) set(n);
    },
    { passive: true },
  );

  const sync = () => {
    section.classList.toggle('is-split', split.matches);
    set(active);
  };
  split.addEventListener('change', sync);
  sync();
});

export {};
