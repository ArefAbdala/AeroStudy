/** Parses "6,125", "6.1e3", "6.1 x 10^3", "6125 Pa", "1/2" to a number or null. Trailing units are ignored. */
export function parseNumber(raw: string): number | null {
  const t = raw.trim().replace(/,/g, '').replace(/\s*[x\u00d7*]\s*10\^?\s*(-?\d+)/i, 'e$1');
  const NUM = '[-+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[-+]?\\d+)?';
  const frac = t.match(new RegExp('^(' + NUM + ')\\s*/\\s*(' + NUM + ')', 'i'));
  if (frac) { const n = Number(frac[1]) / Number(frac[2]); return Number.isFinite(n) ? n : null; }
  const m = t.match(new RegExp('^' + NUM, 'i'));
  return m ? Number(m[0]) : null;
}
export const numericOk = (guess: number, answer: number, tol: number) => Math.abs(guess - answer) <= Math.abs(answer) * tol || (answer === 0 && Math.abs(guess) <= tol);
