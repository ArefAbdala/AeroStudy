import katex from 'katex';
import 'katex/dist/katex.min.css';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const MATH = /(\$\$[\s\S]+?\$\$|\\\([\s\S]+?\\\))/g;

/** Renders plain text with $$display$$ and \(inline\) LaTeX. All non-math text is HTML-escaped. */
export function renderRich(src: string): string {
  return src.split(MATH).map(part => {
    const display = part.startsWith('$$');
    if (display || part.startsWith('\\(')) {
      const tex = display ? part.slice(2, -2) : part.slice(2, -2);
      try { return katex.renderToString(tex, { displayMode: display, throwOnError: false }); } catch { return esc(part); }
    }
    return esc(part);
  }).join('');
}
export function Rich({ text, class: cls = '' }: { text: string; class?: string }) {
  return <span class={`rich ${cls}`} dangerouslySetInnerHTML={{ __html: renderRich(text) }} />;
}
