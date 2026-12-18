import { useMemo, useRef, useState } from 'preact/hooks';
import type { Item } from '../types';
import { Question, type Outcome } from './Question';
import { award, nextHeartIn, update, useStore } from '../store';
import { schedule } from '../srs';

export interface RunResult { total: number; firstTry: number; mistakes: number; xp: number; stars: number; }
interface Props { title: string; items: Item[]; useHearts: boolean; flawlessBonus?: number; onExit: () => void; onFinish: (r: RunResult) => void; }

/** Duolingo-style run: wrong answers go to the back of the queue until answered correctly. */
export function LessonRun({ title, items, useHearts, flawlessBonus = 5, onExit, onFinish }: Props) {
  const s = useStore();
  const [queue, setQueue] = useState<Item[]>(() => [...items]);
  const seen = useRef(new Set<string>());
  const stats = useRef({ firstTry: 0, mistakes: 0 });
  const [step, setStep] = useState(0); // forces Question remount even if the same item repeats
  const total = items.length;
  const doneCount = useMemo(() => total - new Set(queue.map(q => q.id)).size, [queue, total]);

  if (useHearts && s.hearts <= 0) return <OutOfHearts onExit={onExit} />;

  const current = queue[0];
  const handle = (o: Outcome) => {
    const first = !seen.current.has(current.id);
    seen.current.add(current.id);
    update(st => {
      if (first) {
        st.srs[current.id] = schedule(st.srs[current.id], o.grade);
        st.answered++; if (o.correct) st.correct++;
      }
      if (!o.correct && useHearts && st.hearts > 0) { st.hearts--; if (!st.heartsAt) st.heartsAt = Date.now(); }
    });
    if (o.correct) {
      if (first) { stats.current.firstTry++; award(10); }
      const rest = queue.slice(1); setQueue(rest);
      if (rest.length === 0) finish();
    } else {
      stats.current.mistakes++;
      setQueue([...queue.slice(1), current]);
    }
    setStep(n => n + 1);
  };
  const finish = () => {
    const { firstTry, mistakes } = stats.current;
    const bonus = mistakes === 0 ? flawlessBonus : 0;
    if (bonus) award(bonus);
    onFinish({ total, firstTry, mistakes, xp: firstTry * 10 + bonus, stars: mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1 });
  };
  if (!current) return null;
  return (
    <div class="run">
      <div class="run-top">
        <button class="icon-btn" aria-label="Quit" onClick={() => { if (doneCount === 0 || confirm('Quit? Progress in this lesson will be lost.')) onExit(); }}>✕</button>
        <div class="bar" role="progressbar" aria-valuenow={doneCount} aria-valuemax={total} aria-label={title}><i style={{ width: `${(doneCount / total) * 100}%` }} /></div>
        {useHearts && <span class="hearts" aria-label={`${s.hearts} hearts`}>❤️ {s.hearts}</span>}
      </div>
      <Question key={`${current.id}:${step}`} item={current} onDone={handle} />
    </div>
  );
}

function OutOfHearts({ onExit }: { onExit: () => void }) {
  const s = useStore();
  const mins = Math.ceil(nextHeartIn(s) / 60000);
  return (
    <div class="center-card">
      <div class="big-emoji">💔</div>
      <h2>Out of hearts</h2>
      <p class="dim">You get a heart back every 30 minutes (next in about {mins} min). Spaced-repetition review is a good use of the wait, and finishing a review session refills a heart.</p>
      <a class="btn primary full" href="#/review">Go to review</a>
      <button class="btn ghost full" onClick={onExit}>Back to path</button>
    </div>
  );
}
export const giveHeart = () => update(s => { s.hearts = Math.min(5, s.hearts + 1); if (s.hearts >= 5) s.heartsAt = 0; });
