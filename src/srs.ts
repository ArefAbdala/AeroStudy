import type { SrsState } from './types';
export type Grade = 0 | 1 | 2 | 3; // Again, Hard, Good, Easy
const DAY = 86_400_000, MIN = 60_000;

export const newSrs = (): SrsState => ({ ease: 2.5, interval: 0, due: 0, reps: 0, lapses: 0 });

/** SM-2 style scheduler. `interval` is in days; "Again" re-queues in 10 minutes. */
export function schedule(prev: SrsState | undefined, grade: Grade, now = Date.now()): SrsState {
  const s = { ...(prev ?? newSrs()) };
  if (grade === 0) {
    s.reps = 0; s.lapses++; s.interval = 0; s.ease = Math.max(1.3, s.ease - 0.2);
    s.due = now + 10 * MIN; return s;
  }
  if (grade === 1) { s.ease = Math.max(1.3, s.ease - 0.15); s.interval = Math.max(1, Math.round((s.interval || 1) * 1.2)); }
  else if (s.reps === 0) s.interval = grade === 3 ? 3 : 1;
  else if (s.reps === 1) s.interval = grade === 3 ? 6 : 3;
  else s.interval = Math.round(s.interval * s.ease * (grade === 3 ? 1.3 : 1));
  if (grade === 3) s.ease += 0.15;
  s.reps++;
  s.due = now + s.interval * DAY;
  return s;
}
export const isDue = (s: SrsState | undefined, now = Date.now()) => !!s && s.due <= now;
/** Rough "learned" bar: scheduled at least 3 days out. */
export const isMature = (s: SrsState | undefined) => !!s && s.interval >= 3;
