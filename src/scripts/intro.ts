/**
 * Opening sequence (homepage, first page of a browser session).
 *
 * Storyboard, in milliseconds from navigation (or from the click on "Replay introduction"):
 *   0–400      identity, in CSS from the first paint: the white logo appears on the near-black
 *              stage and a thin frame draws itself around the centre. The frame's rectangle is
 *              the aperture the photograph opens in.
 *   400–1080   a narrow vertical slit opens in the frame onto the hero photograph, then two
 *              panels either side open onto wider parts of the SAME photograph. All three are
 *              the hero image itself, in one coordinate space: nothing is stretched or swapped.
 *              (Later if the hero image needs longer to decode.)
 *   1080–1800  the slit grows into the whole stage while the frame lines withdraw to its edges;
 *              the photograph settles from 1.06 to 1.00 and the logo crossfades into the header.
 *   1500–2350  the headline rises line by line; navigation, project credit and the link to the
 *              work arrive with it. The page is then exactly its normal finished state.
 *
 * States: idle → opening → settled | skipped. Skip (button, Escape, scrolling, a click, or
 * moving focus into the page) jumps straight to the finished state. If the photograph fails or
 * takes too long, the sequence is skipped. Independently of this script, an inline <head>
 * timer removes html.intro-on if the script never starts (see Base.astro).
 */
import { restoreLines, splitLines } from './lines';

type State = 'idle' | 'opening' | 'settled' | 'skipped';

const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const FRAME = 'cubic-bezier(0.76, 0, 0.24, 1)';

const overlay = document.querySelector<HTMLElement>('[data-intro]');
const hero = document.querySelector<HTMLElement>('[data-hero]');
const stage = hero?.querySelector<HTMLElement>('[data-hero-stage]') ?? null;
const aperture = hero?.querySelector<HTMLElement>('[data-hero-aperture]') ?? null;
const title = hero?.querySelector<HTMLElement>('[data-hero-title]') ?? null;
const frameEl = overlay?.querySelector<HTMLElement>('[data-intro-frame]') ?? null;
const logo = overlay?.querySelector<HTMLElement>('[data-intro-logo]') ?? null;
const skipBtn = overlay?.querySelector<HTMLButtonElement>('[data-intro-skip]') ?? null;

let state: State = 'idle';
let animations: Animation[] = [];
let clones: HTMLElement[] = [];
let cleanupListeners: (() => void) | null = null;
let startedAt: number | null = null; // performance.now() of a replay; null on first load

const px = (n: number) => `${Math.round(n * 10) / 10}px`;
const inset = (t: number, r: number, b: number, l: number) => `inset(${px(t)} ${px(r)} ${px(b)} ${px(l)})`;

function anim(el: Element | null, keyframes: Keyframe[], opts: KeyframeAnimationOptions) {
  if (!el) return;
  const a = el.animate(keyframes, { fill: 'both', ...opts });
  animations.push(a);
  return a;
}

function heroImage(): HTMLImageElement | null {
  return aperture?.querySelector('img') ?? null;
}

/** Resolve when the hero photograph can be shown, or reject after `limit` ms / on error. */
function imageReady(limit: number): Promise<void> {
  const img = heroImage();
  if (!img) return Promise.reject(new Error('no hero image'));
  const decoded = img.complete && img.naturalWidth > 0 ? Promise.resolve() : img.decode();
  return Promise.race([
    decoded,
    new Promise<void>((_, reject) => window.setTimeout(() => reject(new Error('hero image timeout')), limit)),
  ]);
}

function finish(how: 'settled' | 'skipped') {
  if (state !== 'opening' && state !== 'idle') return;
  state = how;
  cleanupListeners?.();
  cleanupListeners = null;
  for (const a of animations) a.cancel();
  animations = [];
  for (const c of clones) c.remove();
  clones = [];
  if (title) {
    restoreLines(title);
    title.classList.add('is-split', 'is-in'); // finished state: visible, never re-hidden
  }
  // Focus on the Skip button (or anything else in the overlay) would be left on an element that is
  // about to disappear: hand it to the page, where the skip link leads, without moving the view.
  const focused = document.activeElement;
  const hadFocus = !!overlay && !!focused && overlay.contains(focused);
  root.classList.remove('intro-on', 'intro-running');
  if (hadFocus) document.getElementById('main')?.focus({ preventScroll: true });
  root.dataset.introState = how; // read by the QA scripts
  // The reveal system skipped the hero while the intro owned it; it is already in its final state.
}

function bindSkip() {
  const skip = () => finish('skipped');
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Tab' || e.key === 'Shift') return;
    if (e.key === 'Escape') e.preventDefault();
    if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === skipBtn) return; // the button's own click
    skip();
  };
  const onFocus = (e: FocusEvent) => {
    if (overlay && !overlay.contains(e.target as Node)) skip();
  };
  const onPointer = (e: PointerEvent) => {
    if (skipBtn && skipBtn.contains(e.target as Node)) return;
    skip();
  };
  skipBtn?.addEventListener('click', skip);
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('wheel', skip, { passive: true });
  window.addEventListener('touchmove', skip, { passive: true });
  window.addEventListener('pointerdown', onPointer, true);
  document.addEventListener('focusin', onFocus);
  window.addEventListener('pagehide', skip);
  cleanupListeners = () => {
    skipBtn?.removeEventListener('click', skip);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('wheel', skip);
    window.removeEventListener('touchmove', skip);
    window.removeEventListener('pointerdown', onPointer, true);
    document.removeEventListener('focusin', onFocus);
    window.removeEventListener('pagehide', skip);
  };
}

/** Geometry of the opening frame (laid out in CSS), in stage coordinates. */
function geometry() {
  const st = stage!.getBoundingClientRect();
  const fr = frameEl!.getBoundingClientRect();
  const w = st.width;
  const h = st.height;
  const mobile = w < 700;
  const fw = fr.width;
  const fh = fr.height;
  const left = fr.left - st.left;
  const top = fr.top - st.top;
  const gap = mobile ? 6 : 9; // mullions between the three openings
  const cw = Math.round(fw * 0.2); // the central slit
  const sw = (fw - cw - 2 * gap) / 2; // each side panel
  return { w, h, fw, fh, left, top, right: w - left - fw, bottom: h - top - fh, gap, cw, sw, mobile };
}

async function play() {
  if (!overlay || !hero || !stage || !aperture || !frameEl || state === 'opening') return;
  // Identity (logo, frame) is already playing from CSS; the glimpse starts no earlier than
  // 450ms into it: measured from navigation on first load, from the click on a replay.
  const origin = startedAt ?? 0;
  state = 'opening';
  animations = [];
  root.classList.add('intro-on', 'intro-running');
  bindSkip();

  const g = geometry();
  if (title) splitLines(title);

  /* ---- wait for the photograph: the glimpse needs it. At most ~1.6s, then skip. */
  try {
    await imageReady(1600);
  } catch {
    finish('skipped');
    return;
  }
  if (state !== 'opening') return;
  const P = Math.max(0, origin + 400 - performance.now()); // delay before the glimpse, from now

  /* ---- the glimpse: one slit, then two panels, all the same photograph */
  const cx = g.left + g.sw + g.gap; // left edge of the slit
  const slitL = cx;
  const slitR = g.w - cx - g.cw;
  const midY = g.top + g.fh / 2;
  const media = aperture.querySelector<HTMLElement>('[data-hero-media]');

  // Side panels are temporary copies of the aperture (same picture element, so the browser
  // reuses the same file), each clipped to its own opening.
  const makeClone = () => {
    const c = aperture.cloneNode(true) as HTMLElement;
    c.setAttribute('aria-hidden', 'true');
    c.removeAttribute('data-hero-aperture');
    c.classList.add('hero__aperture--clone');
    c.querySelectorAll('img').forEach((im) => {
      im.alt = '';
      im.removeAttribute('fetchpriority');
    });
    aperture.before(c);
    clones.push(c);
    return c;
  };
  const leftPanel = makeClone();
  const rightPanel = makeClone();

  // Closed states for all three openings until their moment.
  const slitClosed = inset(midY, slitR, g.h - midY, slitL);
  const slitOpen = inset(g.top, slitR, g.bottom, slitL);
  const lInner = g.left + g.sw; // inner (mullion) edge of the left panel
  const rInner = g.w - g.left - g.sw;
  const leftClosed = inset(g.top, g.w - lInner, g.bottom, lInner);
  const leftOpen = inset(g.top, g.w - lInner, g.bottom, g.left);
  const rightClosed = inset(g.top, g.w - rInner, g.bottom, rInner);
  const rightOpen = inset(g.top, g.right, g.bottom, rInner);

  anim(aperture, [{ clipPath: slitClosed }, { clipPath: slitOpen, offset: 1 }], { duration: 380, delay: P, easing: FRAME });
  anim(leftPanel, [{ clipPath: leftClosed }, { clipPath: leftOpen }], { duration: 400, delay: P + 220, easing: FRAME });
  anim(rightPanel, [{ clipPath: rightClosed }, { clipPath: rightOpen }], { duration: 400, delay: P + 280, easing: FRAME });

  // A slow dolly inside the frame (1.10 -> 1.06), then the settle (1.06 -> 1.00) during the reveal.
  const dolly = (el: Element | null) => {
    anim(el, [{ transform: 'scale(1.1)' }, { transform: 'scale(1.06)' }], { duration: 680, delay: P, easing: 'linear' });
    anim(el, [{ transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 900, delay: P + 680, easing: EASE, fill: 'forwards' });
  };
  dolly(media);
  dolly(leftPanel.querySelector('[data-hero-media]'));
  dolly(rightPanel.querySelector('[data-hero-media]'));

  /* ---- the reveal: the slit becomes the whole stage, the frame withdraws to its edges */
  const R = P + 680;
  anim(aperture, [{ clipPath: slitOpen }, { clipPath: inset(0, 0, 0, 0) }], { duration: 720, delay: R, easing: FRAME, fill: 'forwards' });
  // The frame withdraws to the stage's edges. Each hairline moves and stretches with transforms
  // only (never left/top/width/height), so the withdrawal causes no layout shift.
  {
    const [lineT, lineR, lineB, lineL] = Array.from(frameEl.children);
    const sx = g.w / g.fw;
    const sy = g.h / g.fh;
    const o = { duration: 720, delay: R, easing: FRAME, fill: 'forwards' as FillMode };
    const move = (el: Element | undefined, to: string) =>
      anim(el ?? null, [{ transform: 'none', transformOrigin: '0 0' }, { transform: to, transformOrigin: '0 0' }], o);
    move(lineT, `translate(${px(-g.left)}, ${px(-g.top)}) scaleX(${sx})`);
    move(lineB, `translate(${px(-g.left)}, ${px(g.bottom)}) scaleX(${sx})`);
    move(lineL, `translate(${px(-g.left)}, ${px(-g.top)}) scaleY(${sy})`);
    move(lineR, `translate(${px(g.right)}, ${px(-g.top)}) scaleY(${sy})`);
    anim(frameEl, [{ opacity: 1 }, { opacity: 0 }], o);
  }
  // Logo: a matched crossfade into the header rather than a flight across the screen.
  anim(logo, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px) scale(0.97)' }], { duration: 360, delay: R + 100, easing: EASE, fill: 'forwards' });
  anim(document.querySelector('[data-header-logo]'), [{ opacity: 0 }, { opacity: 1 }], { duration: 480, delay: R + 300, easing: EASE });

  /* ---- arrival: headline lines, navigation, credit and link */
  const A = P + 1100;
  hero.querySelectorAll<HTMLElement>('[data-hero-shade]').forEach((el) => anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: R + 150, easing: EASE }));
  if (title) {
    title.querySelectorAll<HTMLElement>('.w__i').forEach((w) => {
      const li = Number((w.parentElement as HTMLElement).style.getPropertyValue('--li')) || 0;
      anim(w, [{ transform: 'translate3d(0, 112%, 0)' }, { transform: 'none' }], { duration: 680, delay: A + li * 80, easing: EASE });
    });
  }
  const navItems = document.querySelectorAll('[data-header-nav] > ul > li, [data-header-nav] > .social, [data-menu-toggle]');
  navItems.forEach((el, i) => anim(el, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: A + 60 + i * 40, easing: EASE }));
  hero.querySelectorAll<HTMLElement>('[data-hero-arrive]').forEach((el, i) =>
    anim(el, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: A + 200 + i * 90, easing: EASE }),
  );
  hero.querySelectorAll<HTMLElement>('[data-hero-rule]').forEach((el) =>
    anim(el, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 800, delay: A + 80, easing: EASE }),
  );
  anim(skipBtn, [{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: A + 300, easing: EASE, fill: 'forwards' });

  await Promise.all(animations.map((a) => a.finished.catch(() => undefined)));
  if (state === 'opening') finish('settled');
}

function replay() {
  if (reduced.matches) return;
  if (!hero) {
    // From any other page: ask the homepage to play it once more.
    try {
      sessionStorage.setItem('ethos-intro', 'replay');
    } catch {
      /* storage unavailable: the homepage will simply open normally */
    }
    window.location.href = '/';
    return;
  }
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  state = 'idle';
  title?.classList.remove('is-split', 'is-in', 'is-block');
  startedAt = performance.now();
  root.classList.add('intro-on'); // re-displays the overlay, which restarts its CSS identity phase
  requestAnimationFrame(() => play());
}

// Replay control (footer, every page): revealed only when it can work.
document.querySelectorAll<HTMLButtonElement>('[data-intro-replay]').forEach((btn) => {
  if (reduced.matches) return;
  btn.hidden = false;
  btn.addEventListener('click', replay);
});

if (root.classList.contains('intro-on') && hero) {
  if (reduced.matches) finish('skipped');
  else play().catch(() => finish('skipped'));
}

// Restored from the back/forward cache mid-sequence: show the finished page.
window.addEventListener('pageshow', (e) => {
  if ((e as PageTransitionEvent).persisted && state === 'opening') finish('skipped');
});

export {};
