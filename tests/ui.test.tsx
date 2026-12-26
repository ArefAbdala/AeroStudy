// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { App } from '../src/app';
import { ITEMS } from '../src/content';
import { get } from '../src/store';
import { renderRich } from '../src/components/Rich';

const root = document.createElement('div'); document.body.appendChild(root);
const q = (s: string) => root.querySelector<HTMLElement>(s);
const qa = (s: string) => [...root.querySelectorAll<HTMLElement>(s)];
const go = async (hash: string) => { await act(() => { location.hash = hash; dispatchEvent(new HashChangeEvent('hashchange')); }); };
const visible = (s: string) => { const d = document.createElement('div'); d.innerHTML = renderRich(s); d.querySelectorAll('.katex-mathml').forEach(n => n.remove()); return d.textContent!; };
const norm = (t: string) => t.replace(/\s|\u200b/g, '');
const shown = (el: HTMLElement) => { const c = el.cloneNode(true) as HTMLElement; c.querySelectorAll('.katex-mathml,.key').forEach(n => n.remove()); return c.textContent!; };
const click = (el: HTMLElement) => act(() => { el.click(); });
const type = (el: HTMLInputElement | HTMLTextAreaElement, v: string) => act(() => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); });
const btn = (label: string) => qa('button').find(b => b.textContent === label)!;

async function answerCurrent() {
  const item = ITEMS.get(q('.q')!.getAttribute('data-item')!)!;
  switch (item.kind) {
    case 'card': await click(q('.flash')!); await click(qa('.grade')[2]); return;
    case 'mcq': { const want = norm(visible(item.choices[item.answer])); await click(qa('.choice').find(c => norm(shown(c)).endsWith(want))!); break; }
    case 'tf': await click(qa('.choice')[item.answer ? 0 : 1]); break;
    case 'numeric': await type(q('.numeric input') as HTMLInputElement, String(item.answer)); await act(() => { q('.numeric')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); break;
    case 'match': {
      const [L, R] = qa('.match > div').map(c => [...c.querySelectorAll<HTMLElement>('.chip')]);
      const find = (cs: HTMLElement[], t: string) => cs.find(c => norm(shown(c)).includes(norm(visible(t))))!;
      for (const [l, r] of item.pairs) { await click(find(L, l)); await click(find(R, r)); }
      break;
    }
  }
  const cont = q('.feedback .btn'); if (cont) await click(cont);
}

describe('app smoke', () => {
  it('renders the path: first lesson open, later ones locked', async () => {
    await act(() => { render(<App />, root); });
    expect(qa('.tab').length).toBeGreaterThanOrEqual(8);
    expect(qa('a.node').length).toBe(1);
    expect(qa('.node.locked').length).toBeGreaterThanOrEqual(3);
  });

  it('plays a full lesson answering correctly: XP, stars, SRS and unlocking next lesson', async () => {
    await go(q('a.node')!.getAttribute('href')!);
    let guard = 0;
    while (!q('.stats3') && guard++ < 30) await answerCurrent();
    expect(guard).toBeLessThan(30);
    expect(q('.stats3')!.textContent).toContain('0mistakes');
    const n = Object.keys(get().srs).length;
    expect(n).toBeGreaterThanOrEqual(3);
    expect(get().xp).toBe(n * 10 + 5); // 10 per first-try item + 5 flawless bonus
    expect(Object.values(get().done)[0].stars).toBe(3);
    expect(get().hearts).toBe(5);
    await go('#/'); expect(qa('a.node').length).toBe(2);
  });

  it('a wrong answer costs a heart and the item is asked again', async () => {
    await go(q('a.node.cur')!.getAttribute('href')!);
    const first = q('.q')!.getAttribute('data-item')!;
    const item = ITEMS.get(first)!;
    if (item.kind === 'mcq') { await click(qa('.choice').find(c => !norm(shown(c)).endsWith(norm(visible(item.choices[item.answer]))))!); }
    else if (item.kind === 'tf') { await click(qa('.choice')[item.answer ? 1 : 0]); }
    else { await answerCurrent(); return; }
    expect(q('.feedback.bad')).toBeTruthy();
    // nothing is revealed until asked
    expect(q('.feedback .steps')).toBeNull(); expect(q('.feedback .explain')).toBeNull(); expect(q('.choice.right')).toBeNull();
    await click(btn('Show steps'));
    expect(qa('.feedback .steps li').length).toBeGreaterThanOrEqual(2);
    await click(q('.feedback .btn')!);
    expect(get().hearts).toBe(4);
    let seenAgain = false, guard = 0;
    while (!q('.stats3') && guard++ < 30) { if (q('.q')!.getAttribute('data-item') === first) seenAgain = true; await answerCurrent(); }
    expect(seenAgain).toBe(true);
    expect(q('.stats3')!.textContent).not.toContain('0mistakes');
  });

  it('hint is hidden until requested, then shown; correct answers skip the steps panel', async () => {
    await go('#/');
    await go(q('a.node.cur')!.getAttribute('href')!);
    let guard = 0;
    while (q('.q .flash') && guard++ < 30) await answerCurrent();
    const item = ITEMS.get(q('.q')!.getAttribute('data-item')!)!;
    if (item.kind === 'card') return;
    expect(q('.hint-box')).toBeNull();
    await click(btn('💡 Show hint'));
    expect(q('.hint-box')!.textContent).toContain('Hint');
    await answerCurrent();
  });

  it('review, decks and progress screens render', async () => {
    for (const h of ['#/review', '#/decks', '#/me']) { await go(h); expect(q('h1')).toBeTruthy(); }
    await go('#/review'); expect(root.textContent).toContain('learned');
  });

  it('custom deck: create, bulk import, study with flip and grade', async () => {
    await go('#/decks');
    await type(q('input[aria-label="New deck name"]') as HTMLInputElement, 'My deck');
    await act(() => { q('form.inline')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    const id = get().decks[0].id;
    await go(`#/deck/${id}`); await click(btn('Import / export'));
    await type(q('textarea[aria-label="Bulk import"]') as HTMLTextAreaElement, 'Mach number, V/a\nCp\t(p-pinf)/q');
    await click(btn('Import'));
    expect(get().decks[0].cards.map(c => c.front)).toEqual(['Mach number', 'Cp']);
    await go(`#/deck/${id}/study`); await click(btn('Flip cards'));
    await click(q('.flash')!); await click(qa('.grade')[2]);
    expect(Object.keys(get().srs).some(k => k.startsWith(`deck:${id}`))).toBe(true);
  });
});
