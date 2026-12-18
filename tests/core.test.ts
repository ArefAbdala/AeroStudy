import { describe, expect, it, vi, beforeEach } from 'vitest';
import { schedule, newSrs, isDue } from '../src/srs';
import { parseNumber, numericOk } from '../src/numeric';

describe('parseNumber', () => {
  it.each([['6125', 6125], ['6,125', 6125], ['6.125e3', 6125], ['6.125 x 10^3', 6125], ['6125 Pa', 6125], ['1/2', 0.5], ['-3.5', -3.5], ['.5', 0.5]])('%s -> %s', (i, o) => expect(parseNumber(i)).toBeCloseTo(o as number, 9));
  it.each(['', 'abc', '--', 'Pa'])('rejects %j', i => expect(parseNumber(i)).toBeNull());
  it('tolerance is relative', () => { expect(numericOk(6200, 6125, 0.02)).toBe(true); expect(numericOk(6300, 6125, 0.02)).toBe(false); expect(numericOk(0.0310, 0.02996, 0.02)).toBe(false); expect(numericOk(0.0300, 0.02996, 0.02)).toBe(true); });
});

describe('srs schedule', () => {
  const t0 = 1_000_000_000_000, DAY = 86_400_000;
  it('good ladder is 1d, 3d, then grows by ease', () => {
    let s = schedule(undefined, 2, t0); expect(s.interval).toBe(1);
    s = schedule(s, 2, t0); expect(s.interval).toBe(3);
    s = schedule(s, 2, t0); expect(s.interval).toBe(Math.round(3 * 2.5));
    expect(s.due).toBe(t0 + s.interval * DAY);
  });
  it('again resets, counts a lapse, lowers ease (floor 1.3), returns in 10 min', () => {
    let s = schedule(schedule(undefined, 2, t0), 2, t0);
    s = schedule(s, 0, t0); expect(s).toMatchObject({ reps: 0, interval: 0, lapses: 1 }); expect(s.due).toBe(t0 + 600_000);
    for (let i = 0; i < 20; i++) s = schedule(s, 0, t0); expect(s.ease).toBeCloseTo(1.3);
  });
  it('easy increases ease; hard always moves forward at least a day', () => {
    expect(schedule(newSrs(), 3, t0).ease).toBeGreaterThan(2.5);
    expect(schedule(newSrs(), 1, t0).interval).toBeGreaterThanOrEqual(1);
  });
  it('isDue', () => { expect(isDue(undefined)).toBe(false); expect(isDue({ ...newSrs(), due: 5 }, 10)).toBe(true); expect(isDue({ ...newSrs(), due: 50 }, 10)).toBe(false); });
});

describe('streak + freeze', () => {
  beforeEach(() => { vi.resetModules(); const mem = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }); vi.useFakeTimers(); });
  const day = (iso: string) => vi.setSystemTime(new Date(iso + 'T12:00:00'));
  it('counts consecutive days, uses one freeze for a single missed day, resets after a longer gap', async () => {
    const st = await import('../src/store');
    day('2026-03-01'); st.award(10); expect(st.get().streak).toBe(1);
    day('2026-03-02'); st.award(10); expect(st.get().streak).toBe(2);
    day('2026-03-04'); expect(st.liveStreak(st.get())).toBe(2); st.award(10); // missed 03-03: freeze saves it
    expect(st.get().streak).toBe(3); expect(st.get().freezes).toBe(0);
    day('2026-03-06'); expect(st.liveStreak(st.get())).toBe(0); st.award(10); // missed again, no freeze left
    expect(st.get().streak).toBe(1);
  });
  it('xp accumulates per day', async () => {
    const st = await import('../src/store'); day('2026-03-01'); st.award(10); st.award(5);
    expect(st.xpToday(st.get())).toBe(15); expect(st.get().xp).toBe(15);
  });
  it('hearts regenerate one per 30 minutes', async () => {
    const st = await import('../src/store'); day('2026-03-01');
    st.update(s => { s.hearts = 2; s.heartsAt = Date.now(); });
    vi.advanceTimersByTime(65 * 60_000); st.update(() => {}); expect(st.get().hearts).toBe(4);
  });
});

describe('content + path', () => {
  it('every lesson has 1-5 items and lessons chain in order', async () => {
    const fs = await import('node:fs');
    const { buildPath } = await import('../src/content-build');
    for (const f of fs.readdirSync('content')) {
      const t = JSON.parse(fs.readFileSync('content/' + f, 'utf8'));
      const units = buildPath(t); const lessons = units.flatMap(u => u.lessons);
      expect(lessons.map(l => l.index)).toEqual(lessons.map((_, i) => i));
      expect(lessons.reduce((n, l) => n + l.items.length, 0)).toBe(t.items.length);
      for (const l of lessons) { expect(l.items.length).toBeGreaterThanOrEqual(1); expect(l.items.length).toBeLessThanOrEqual(5); }
    }
  });
});
