import { useMemo, useState } from 'preact/hooks';
import { ITEMS } from '../content';
import { LessonRun, giveHeart, type RunResult } from '../components/LessonRun';
import { isDue } from '../srs';
import { useStore } from '../store';
import { Rich } from '../components/Rich';
import type { Item } from '../types';

const SIZE = 12;
export function ReviewScreen() {
  const s = useStore();
  const [mode, setMode] = useState<'idle' | 'due' | 'weak'>('idle');
  const [res, setRes] = useState<RunResult | null>(null);
  const now = Date.now();
  const entries = Object.entries(s.srs).filter(([id]) => ITEMS.has(id));
  const due = entries.filter(([, v]) => isDue(v, now)).sort((a, b) => a[1].due - b[1].due);
  const weak = [...entries].sort((a, b) => b[1].lapses - a[1].lapses || a[1].ease - b[1].ease).filter(([, v]) => v.lapses > 0 || v.ease < 2.3);
  // Freeze the queue when a session starts so it doesn't reshuffle while answering.
  const items = useMemo<Item[]>(() => (mode === 'due' ? due : mode === 'weak' ? weak : []).slice(0, SIZE).map(([id]) => ITEMS.get(id)!), [mode]);

  if (res) return (
    <div class="center-card">
      <div class="big-emoji">🧠</div><h2>Review done</h2>
      <p class="dim">{res.firstTry}/{res.total} right first time. {res.total >= 5 ? 'You earned a heart back.' : ''}</p>
      <a class="btn primary full" href="#/">Back to path</a>
      <button class="btn ghost full" onClick={() => { setRes(null); setMode('idle'); }}>Review more</button>
    </div>);
  if (mode !== 'idle') return <LessonRun title="Review" items={items} useHearts={false} flawlessBonus={5} onExit={() => setMode('idle')} onFinish={r => { if (r.total >= 5) giveHeart(); setRes(r); }} />;

  const nextDue = entries.filter(([, v]) => v.due > now).sort((a, b) => a[1].due - b[1].due)[0];
  return (
    <div class="screen">
      <h1>Review</h1>
      <p class="dim">Questions you've answered come back on a spaced schedule, so they stick. Miss one and it returns sooner.</p>
      <div class="card">
        <div class="stat-big">{due.length}</div><div class="dim">due now of {entries.length} learned</div>
        <button class="btn primary full" disabled={!due.length} onClick={() => setMode('due')}>{due.length ? `Review ${Math.min(SIZE, due.length)} due` : 'Nothing due'}</button>
        {!due.length && nextDue && <p class="dim small">Next review {when(nextDue[1].due - now)}.</p>}
        {!entries.length && <p class="dim small">Finish a lesson first and your questions will appear here.</p>}
      </div>
      <div class="card">
        <h3>Weak spots</h3>
        <p class="dim small">Items you've missed or that keep coming back.</p>
        {weak.slice(0, 3).map(([id]) => { const it = ITEMS.get(id)!; return <p key={id} class="weak"><Rich text={it.kind === 'card' ? it.front : it.prompt} /></p>; })}
        <button class="btn secondary full" disabled={!weak.length} onClick={() => setMode('weak')}>{weak.length ? `Practice ${Math.min(SIZE, weak.length)} weak spots` : 'No weak spots yet'}</button>
      </div>
    </div>
  );
}
function when(ms: number) { const m = Math.round(ms / 60000); if (m < 60) return `in ${m} min`; const h = Math.round(m / 60); return h < 24 ? `in ${h} h` : `in ${Math.round(h / 24)} d`; }
