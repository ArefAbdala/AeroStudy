import { useState } from 'preact/hooks';
import { TOPICS, lessonsOf } from '../content';
import { LessonRun, type RunResult } from '../components/LessonRun';
import { update } from '../store';

export function LessonScreen({ id }: { id: string }) {
  const lesson = TOPICS.flatMap(t => lessonsOf(t.id)).find(l => l.id === id);
  const [res, setRes] = useState<RunResult | null>(null);
  if (!lesson) return <div class="center-card"><p>Lesson not found.</p><a class="btn primary" href="#/">Back</a></div>;
  const exit = () => { location.hash = '#/'; };
  if (res) {
    const next = lessonsOf(lesson.topicId)[lesson.index + 1];
    return (
      <div class="center-card">
        <div class="big-emoji">{'⭐'.repeat(res.stars)}</div>
        <h2>{res.mistakes === 0 ? 'Flawless!' : 'Lesson complete'}</h2>
        <div class="stats3">
          <div><b>+{res.xp}</b><small>XP</small></div>
          <div><b>{res.firstTry}/{res.total}</b><small>first try</small></div>
          <div><b>{res.mistakes}</b><small>mistakes</small></div>
        </div>
        {next ? <a class="btn primary full" href={`#/lesson/${encodeURIComponent(next.id)}`}>Next lesson</a> : <a class="btn primary full" href="#/">Back to path</a>}
        <a class="btn ghost full" href="#/">Path</a>
      </div>
    );
  }
  return <LessonRun title={lesson.title} items={lesson.items} useHearts onExit={exit} onFinish={r => {
    update(s => { s.done[lesson.id] = { stars: Math.max(s.done[lesson.id]?.stars ?? 0, r.stars) }; });
    setRes(r);
  }} />;
}
