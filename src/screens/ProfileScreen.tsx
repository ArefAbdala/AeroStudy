import { useState } from 'preact/hooks';
import { TOPICS, lessonsOf } from '../content';
import { MAX_HEARTS, dayKey, get, liveStreak, resetAll, update, useStore, xpToday, type State } from '../store';
import { isMature } from '../srs';

export function ProfileScreen() {
  const s = useStore();
  const [msg, setMsg] = useState('');
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (13 - i)); const k = dayKey(d); return { k, xp: s.xpByDay[k] ?? 0 }; });
  const max = Math.max(s.goal, ...days.map(d => d.xp));
  const acc = s.answered ? Math.round((100 * s.correct) / s.answered) : 0;
  const mature = Object.values(s.srs).filter(isMature).length;
  const exportJson = async () => { const j = JSON.stringify(get()); try { await navigator.clipboard.writeText(j); setMsg('Progress copied to clipboard.'); } catch { setMsg(j); } };
  const importJson = () => {
    const raw = prompt('Paste exported progress JSON. This replaces your current progress.');
    if (!raw) return;
    try { const o = JSON.parse(raw) as State; if (o.v !== 2 || typeof o.xp !== 'number') throw new Error('bad'); update(st => { Object.assign(st, o); }); setMsg('Progress imported.'); } catch { setMsg('That is not valid AeroStudy progress.'); }
  };
  return (
    <div class="screen">
      <h1>Progress</h1>
      <div class="stats3 card">
        <div><b>🔥 {liveStreak(s)}</b><small>day streak</small></div>
        <div><b>{s.xp}</b><small>total XP</small></div>
        <div><b>{acc}%</b><small>accuracy</small></div>
      </div>
      <div class="card">
        <div class="row"><b>Daily goal</b><span class="dim small">{xpToday(s)} / {s.goal} XP today</span></div>
        <div class="bar"><i style={{ width: `${Math.min(100, (xpToday(s) / s.goal) * 100)}%` }} /></div>
        <div class="seg" role="group" aria-label="Daily goal">
          {[30, 50, 100].map(g => <button key={g} class={s.goal === g ? 'on' : ''} onClick={() => update(st => { st.goal = g; })}>{g === 30 ? 'Casual' : g === 50 ? 'Regular' : 'Intense'} · {g}</button>)}
        </div>
      </div>
      <div class="card">
        <b>Last 14 days</b>
        <div class="spark" role="img" aria-label="XP per day, last 14 days">
          {days.map(d => <i key={d.k} title={`${d.k}: ${d.xp} XP`} class={d.xp >= s.goal ? 'hit' : ''} style={{ height: `${Math.max(4, (d.xp / max) * 100)}%` }} />)}
        </div>
      </div>
      <div class="card">
        <div class="row"><b>Hearts</b><span>{'❤️'.repeat(s.hearts)}{'🖤'.repeat(MAX_HEARTS - s.hearts)}</span></div>
        <div class="row"><b>Streak freezes</b><span>{'🧊'.repeat(s.freezes) || 'none'}</span></div>
        <div class="row"><b>Best streak</b><span>{s.best} days</span></div>
        <div class="row"><b>Questions mastered</b><span>{mature} of {Object.keys(s.srs).length} seen</span></div>
      </div>
      <h3 class="section">By topic</h3>
      {TOPICS.map(t => { const ls = lessonsOf(t.id); const d = ls.filter(l => s.done[l.id]).length; return (
        <div key={t.id} class="card"><div class="row"><b>{t.icon} {t.name}</b><span class="dim small">{d}/{ls.length} lessons</span></div>
          <div class="bar thin" style={{ '--c': t.color }}><i style={{ width: `${(d / ls.length) * 100}%` }} /></div></div>); })}
      <h3 class="section">Data</h3>
      <p class="dim small">Everything is stored on this device only. Export to move it to another one.</p>
      <div class="inline"><button class="btn secondary" onClick={exportJson}>Export</button><button class="btn secondary" onClick={importJson}>Import</button>
        <button class="btn danger" onClick={() => { if (confirm('Erase all progress and decks on this device?')) resetAll(); }}>Reset</button></div>
      {msg && <p class="small dim" role="status" style={{ wordBreak: 'break-all' }}>{msg}</p>}
    </div>
  );
}
