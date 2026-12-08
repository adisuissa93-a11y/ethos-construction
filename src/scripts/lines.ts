/**
 * Line masks for headings. Words are wrapped in masked spans that share their line's index
 * (--li), so each line rises as one; once the motion has settled the heading gets its
 * original markup back. Used by the reveal system and by the opening sequence.
 */
const originals = new WeakMap<HTMLElement, Node[]>();

export function splitLines(el: HTMLElement): number {
  if (el.classList.contains('is-split')) return Number(el.dataset.lineCount || 1);
  // Headings with interactive content keep their DOM; they reveal as one block.
  if (el.querySelector('a, button, input')) {
    el.classList.add('is-split', 'is-block');
    el.dataset.lineCount = '1';
    return 1;
  }
  originals.set(el, Array.from(el.childNodes).map((n) => n.cloneNode(true)));
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  const words: HTMLElement[] = [];
  for (const t of texts) {
    if (t.parentElement?.closest('.visually-hidden')) continue;
    const frag = document.createDocumentFragment();
    for (const part of t.data.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        frag.append(part);
        continue;
      }
      const outer = document.createElement('span');
      outer.className = 'w';
      const inner = document.createElement('span');
      inner.className = 'w__i';
      inner.textContent = part;
      outer.append(inner);
      frag.append(outer);
      words.push(outer);
    }
    t.replaceWith(frag);
  }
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
  const nodes = originals.get(el);
  if (!nodes) return;
  el.replaceChildren(...nodes);
  originals.delete(el);
}

export function revealLines(el: HTMLElement) {
  const lines = splitLines(el);
  const i = parseFloat(getComputedStyle(el).getPropertyValue('--i')) || 0;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')));
  // After the last line has settled (see .w__i in global.css: 820ms, 70ms per line and per --i).
  window.setTimeout(() => restoreLines(el), 1000 + lines * 70 + i * 70);
}
