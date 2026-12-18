import { useState } from 'preact/hooks';
import { PATHS, TOPICS, lessonsOf } from '../content';
import { useStore } from '../store';

export function PathScreen() {
  const s = useStore();
  const [topicId, setTopicId] = useState(localStorage.getItem('aerostudy.topic') ?? TOPICS[0].id);
  const topic = TOPICS.find(t => t.id === topicId) ?? TOPICS[0];
  const units = PATHS.get(topic.id)!;
  const all = lessonsOf(topic.id);
  const doneN = all.filter(l => s.done[l.id]).length;
  const choose = (id: string) => { setTopicId(id); localStorage.setItem('aerostudy.topic', id); };
  const unlocked = (idx: number) => idx === 0 || !!s.done[all[idx - 1].id];
  const nextIdx = all.findIndex(l => !s.done[l.id]);

  return (
    <div class="screen">
      <div class="tabs" role="tablist" aria-label="Topics">
        {TOPICS.map(t => <button key={t.id} role="tab" aria-selected={t.id === topic.id} class={`tab ${t.id === topic.id ? 'on' : ''}`} onClick={() => choose(t.id)}><span aria-hidden>{t.icon}</span> {t.name}</button>)}
      </div>
      <div class="hero" style={{ '--c': topic.color }}>
        <div><h1>{topic.icon} {topic.name}</h1><p class="dim">{doneN} of {all.length} lessons complete</p></div>
        <div class="bar thin"><i style={{ width: `${(doneN / all.length) * 100}%` }} /></div>
      </div>
      {units.map(u => (
        <section key={u.unit} class="unit">
          <h2 class="unit-title" style={{ '--c': topic.color }}>{u.title}</h2>
          <div class="nodes">
            {u.lessons.map(l => {
              const done = s.done[l.id], open = unlocked(l.index), cur = l.index === nextIdx;
              const offset = [0, 38, 54, 38, 0, -38, -54, -38][l.index % 8];
              const label = `${l.title}${done ? `, ${done.stars} stars` : open ? '' : ', locked'}`;
              return (
                <div key={l.id} class="node-row" style={{ transform: `translateX(${offset}px)` }}>
                  {open ? <a class={`node ${done ? 'done' : ''} ${cur ? 'cur' : ''}`} href={`#/lesson/${encodeURIComponent(l.id)}`} aria-label={label} style={{ '--c': topic.color }}>{done ? '★' : cur ? '▶' : '●'}</a>
                    : <span class="node locked" aria-label={label}>🔒</span>}
                  <small class="node-label">{l.title} · {l.items.length}q{done ? ` · ${'★'.repeat(done.stars)}` : ''}</small>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
