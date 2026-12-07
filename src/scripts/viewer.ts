/**
 * Image viewer behaviour for <dialog data-viewer> elements.
 * Openers are links with data-viewer-open="<dialog id>" and data-viewer-index; without
 * JavaScript those links simply open the large image.
 */
interface ViewerImage {
  src: string;
  srcset: string;
  width: number;
  height: number;
  alt: string;
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function setup(dialog: HTMLDialogElement) {
  if (dialog.dataset.ready) return;
  dialog.dataset.ready = 'true';
  const data: ViewerImage[] = JSON.parse(dialog.querySelector('[data-viewer-data]')?.textContent || '[]');
  const img = dialog.querySelector<HTMLImageElement>('[data-viewer-img]')!;
  const count = dialog.querySelector<HTMLElement>('[data-viewer-count]')!;
  const prev = dialog.querySelector<HTMLButtonElement>('[data-viewer-prev]')!;
  const next = dialog.querySelector<HTMLButtonElement>('[data-viewer-next]')!;
  const close = dialog.querySelector<HTMLButtonElement>('[data-viewer-close]')!;
  const stage = dialog.querySelector<HTMLElement>('[data-viewer-stage]')!;
  let index = 0;
  let opener: HTMLElement | null = null;
  const preloaded = new Set<number>();

  const preload = (i: number) => {
    const k = (i + data.length) % data.length;
    if (preloaded.has(k) || !data[k]) return;
    preloaded.add(k);
    const pre = new Image();
    pre.sizes = '100vw';
    pre.srcset = data[k].srcset;
    pre.src = data[k].src;
  };

  const show = (i: number) => {
    index = (i + data.length) % data.length;
    const item = data[index];
    img.classList.add('is-loading');
    const done = () => img.classList.remove('is-loading');
    img.onload = done;
    img.onerror = done;
    img.width = item.width;
    img.height = item.height;
    img.sizes = '100vw';
    img.srcset = item.srcset;
    img.src = item.src;
    img.alt = item.alt;
    if (img.complete) requestAnimationFrame(done);
    count.textContent = `${index + 1} / ${data.length}`;
    const single = data.length < 2;
    prev.hidden = single;
    next.hidden = single;
    preload(index + 1);
    preload(index - 1);
  };

  const open = (i: number, from: HTMLElement | null) => {
    opener = from;
    show(i);
    document.documentElement.style.overflow = 'hidden';
    dialog.showModal();
    close.focus();
  };

  dialog.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    img.removeAttribute('src');
    img.removeAttribute('srcset');
    opener?.focus({ preventScroll: true });
    opener = null;
  });

  prev.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  close.addEventListener('click', () => dialog.close());

  // Clicking the dark surround (not the photograph or a control) closes the viewer.
  dialog.addEventListener('click', (e) => {
    if (e.target === stage || e.target === dialog) dialog.close();
  });

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      show(index + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      show(index - 1);
    } else if (e.key === 'Tab') {
      // Keep focus within the viewer's controls.
      const focusables = [close, prev, next].filter((b) => !b.hidden);
      const at = focusables.indexOf(document.activeElement as HTMLButtonElement);
      e.preventDefault();
      const step = e.shiftKey ? -1 : 1;
      focusables[(at + step + focusables.length) % focusables.length].focus();
    }
  });

  // Swipe between photographs on touch screens.
  let startX = 0;
  let startY = 0;
  let tracking = false;
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    tracking = true;
    startX = e.clientX;
    startY = e.clientY;
  });
  stage.addEventListener('pointerup', (e) => {
    if (!tracking) return;
    tracking = false;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) show(index + (dx < 0 ? 1 : -1));
  });
  stage.addEventListener('pointercancel', () => (tracking = false));

  img.style.transitionDuration = reduced() ? '0ms' : '';
  return open;
}

const openers = new Map<string, (i: number, from: HTMLElement | null) => void>();
document.querySelectorAll<HTMLDialogElement>('dialog[data-viewer]').forEach((d) => {
  if (typeof d.showModal !== 'function') return; // very old browsers keep the plain links
  const open = setup(d);
  if (open) openers.set(d.id, open);
});

document.addEventListener('click', (e) => {
  const trigger = (e.target as Element | null)?.closest<HTMLElement>('[data-viewer-open]');
  if (!trigger || e.defaultPrevented) return;
  if (e instanceof MouseEvent && (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)) return;
  const open = openers.get(trigger.dataset.viewerOpen || '');
  if (!open) return;
  e.preventDefault();
  open(Number(trigger.dataset.viewerIndex || 0), trigger);
});

export {};
