/**
 * Renders the small inline syntax used in content JSON:
 *   [label](href)  **bold**  _italic_  and newline → <br>
 * Everything else is HTML-escaped, so content can never inject markup.
 */
const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function isExternal(href: string): boolean {
  return /^https?:\/\//.test(href);
}

export function inline(text: string): string {
  const parts: string[] = [];
  const linkRe = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(text))) {
    parts.push(formatting(escape(text.slice(last, m.index))));
    const [, label, href] = m;
    const ext = isExternal(href);
    const attrs = ext ? ' rel="noopener" class="link link--external"' : ' class="link"';
    const extHint = ext ? '<span class="visually-hidden"> (external site)</span>' : '';
    parts.push(`<a href="${escape(href)}"${attrs}>${formatting(escape(label))}${extHint}</a>`);
    last = m.index + m[0].length;
  }
  parts.push(formatting(escape(text.slice(last))));
  return parts.join('');
}

function formatting(s: string): string {
  return s
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(“])_(.+?)_(?=$|[\s.,;:)”])/g, '$1<em>$2</em>')
    .replace(/\n/g, '<br>');
}

/** Plain text (links reduced to their labels), for meta tags and aria labels. */
export function plain(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*|_/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
