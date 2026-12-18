import { useEffect, useState } from 'preact/hooks';
import type { Deck, SrsState } from './types';

export interface State {
  v: 2; xp: number; xpByDay: Record<string, number>; goal: number;
  streak: number; best: number; lastDay: string | null; freezes: number;
  hearts: number; heartsAt: number;
  done: Record<string, { stars: number }>;
  srs: Record<string, SrsState>;
  decks: Deck[];
  answered: number; correct: number;
}
export const MAX_HEARTS = 5, HEART_MS = 30 * 60_000;
const KEY = 'aerostudy.v2';
const fresh = (): State => ({ v: 2, xp: 0, xpByDay: {}, goal: 50, streak: 0, best: 0, lastDay: null, freezes: 1, hearts: MAX_HEARTS, heartsAt: 0, done: {}, srs: {}, decks: [], answered: 0, correct: 0 });

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysBetween = (a: string, b: string) => Math.round((new Date(b + 'T00:00').getTime() - new Date(a + 'T00:00').getTime()) / 86_400_000);

function load(): State {
  try { const raw = localStorage.getItem(KEY); if (raw) return { ...fresh(), ...JSON.parse(raw) }; } catch { /* corrupted: start fresh */ }
  return fresh();
}
let state = load();
const subs = new Set<() => void>();
export const get = () => state;
export function update(fn: (s: State) => void) {
  state = structuredClone(state); fn(state); regenHearts(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full/blocked */ }
  subs.forEach(f => f());
}
export function useStore(): State {
  const [, force] = useState(0);
  useEffect(() => { const f = () => force(n => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return state;
}

function regenHearts(s: State) {
  if (s.hearts >= MAX_HEARTS) { s.heartsAt = 0; return; }
  const now = Date.now();
  if (!s.heartsAt) { s.heartsAt = now; return; }
  const gained = Math.floor((now - s.heartsAt) / HEART_MS);
  if (gained > 0) { s.hearts = Math.min(MAX_HEARTS, s.hearts + gained); s.heartsAt = s.hearts >= MAX_HEARTS ? 0 : s.heartsAt + gained * HEART_MS; }
}
/** Ms until the next heart, or 0 if full. */
export const nextHeartIn = (s: State) => (s.hearts >= MAX_HEARTS || !s.heartsAt ? 0 : Math.max(0, s.heartsAt + HEART_MS - Date.now()));

/** Call whenever the user earns XP / completes study work. Handles streak (with one freeze) and daily XP. */
export function award(xp: number) {
  update(s => {
    const today = dayKey();
    if (s.lastDay !== today) {
      const gap = s.lastDay ? daysBetween(s.lastDay, today) : 0;
      if (!s.lastDay || gap > 2 || (gap === 2 && s.freezes < 1)) s.streak = 1;
      else { if (gap === 2) s.freezes--; s.streak++; }
      if (s.streak > 0 && s.streak % 7 === 0 && s.freezes < 2) s.freezes++;
      s.best = Math.max(s.best, s.streak); s.lastDay = today;
    }
    s.xp += xp; s.xpByDay[today] = (s.xpByDay[today] ?? 0) + xp;
  });
}
export const xpToday = (s: State) => s.xpByDay[dayKey()] ?? 0;
/** Streak shown to the user: broken if they've missed more than the freeze can cover. */
export function liveStreak(s: State) {
  if (!s.lastDay) return 0;
  const gap = daysBetween(s.lastDay, dayKey());
  return gap <= 1 || (gap === 2 && s.freezes >= 1) ? s.streak : 0;
}
export function resetAll() { state = fresh(); localStorage.removeItem(KEY); subs.forEach(f => f()); }
