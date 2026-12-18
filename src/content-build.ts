import type { Item, Lesson, Topic, UnitPath } from './types';

const LESSON_SIZE = 5;
const pretty = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

/** Units = subtopics in order of first appearance; lessons = chunks of up to 5 items, easy items first. */
export function buildPath(t: Topic): UnitPath[] {
  const byUnit = new Map<string, Item[]>();
  t.items.forEach(i => (byUnit.get(i.unit) ?? byUnit.set(i.unit, []).get(i.unit)!).push(i));
  const rank = { easy: 0, medium: 1, hard: 2 } as const;
  const units: UnitPath[] = [];
  for (const [unit, items] of byUnit) {
    const sorted = [...items].sort((a, b) => rank[a.difficulty] - rank[b.difficulty]);
    const n = Math.ceil(sorted.length / LESSON_SIZE);
    const lessons: Lesson[] = [];
    // Spread items evenly so no lesson ends up with a single leftover.
    for (let k = 0; k < n; k++) {
      const chunk = sorted.filter((_, idx) => idx % n === k);
      lessons.push({ id: `${t.id}:${unit}:${k + 1}`, topicId: t.id, unit, title: n > 1 ? `${pretty(unit)} ${k + 1}` : pretty(unit), index: 0, items: chunk });
    }
    units.push({ topicId: t.id, unit, title: pretty(unit), lessons });
  }
  let i = 0;
  units.forEach(u => u.lessons.forEach(l => (l.index = i++)));
  return units;
}
