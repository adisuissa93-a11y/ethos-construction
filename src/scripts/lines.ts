/**
 * Line masks for headings. Words are wrapped in masked spans that share their line's index
 * (--li), so each line rises as one; once the motion has settled the wrappers are removed again
 * and the heading is left exactly as it was. Used by the reveal system and by the opening
 * sequence.
 *
 * An element marked [data-line-item] inside a heading (a photograph set into the line) is
 * masked and lifted like a word. The wrappers are taken off in place rather than the heading
 * being rebuilt from a copy, so such an element keeps its loaded image and its state.
 */
const splitHeadings = new WeakSet<HTMLElement>();

function wrap(content: Node): HTMLElement {
  const outer = document.createElement('span');
  outer.className = 'w';
  const inner = document.createElement('span');
  inner.className = 'w__i';
  inner.append(content);
  outer.append(inner);
  return outer;
}

export function splitLines(el: HTMLElement): number {
  if (el.classList.contains('is-split')) return Number(el.dataset.lineCount || 1);
  // Headings with interactive content keep their DOM; they reveal as one block.
  if (el.querySelector('a, button, input')) {
    el.classList.add('is-split', 'is-block');
    el.dataset.lineCount = '1';
    return 1;
  }
  splitHeadings.add(el);
  const items = Array.from(el.querySelectorAll<HTMLElement>('[data-line-item]'));
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) {
    const t = walker.currentNode as Text;
    if (!items.some((item) => item.contains(t))) texts.push(t);
  }
  for (const t of texts) {
    if (t.parentElement?.closest('.visually-hidden')) continue;
    const frag = document.createDocumentFragment();
    for (const part of t.data.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) frag.append(part);
      else frag.append(wrap(document.createTextNode(part)));
    }
    t.replaceWith(frag);
  }
  for (const item of items) {
    const place = document.createComment('');
    item.replaceWith(place);
    place.replaceWith(wrap(item));
  }
  const words = Array.from(el.querySelectorAll<HTMLElement>('.w'));
  let line = -1;
  let lastTop = -Infinity;
  for (const w of words) {
    const top = w.getBoundingClientRect().top;
    if (top > lastTop + 4) {
      line += 1;
      lastTop = top;
    }
    w.style.setProperty('--li', String(line));
  }
  el.classList.add('is-split');
  el.dataset.lineCount = String(line + 1);
  return line + 1;
}

export function restoreLines(el: HTMLElement) {
  if (!splitHeadings.has(el)) return;
  for (const w of Array.from(el.querySelectorAll<HTMLElement>('.w'))) {
    const inner = w.firstElementChild;
    w.replaceWith(...Array.from((inner ?? w).childNodes));
  }
  el.normalize();
  splitHeadings.delete(el);
}

export function revealLines(el: HTMLElement) {
  const lines = splitLines(el);
  const i = parseFloat(getComputedStyle(el).getPropertyValue('--i')) || 0;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')));
  // After the last line has settled (see .w__i in global.css: 820ms, 70ms per line and per --i).
  window.setTimeout(() => restoreLines(el), 1000 + lines * 70 + i * 70);
}
