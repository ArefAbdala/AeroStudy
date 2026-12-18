// One-off: converts the v1 QUESTIONS array into content/<topic>.json (v2 schema).
// Drops unsourced `companies`, `stages`, `recentlyAsked*` metadata on purpose.
import fs from 'node:fs';
const html = fs.readFileSync('legacy/index.legacy.html', 'utf8');
const start = html.indexOf('const QUESTIONS=[');
const end = html.indexOf('// === PROGRESS', start); const cut = html.lastIndexOf(']', end);
const Q = new Function(html.slice(start, cut + 1).replace('const QUESTIONS=', 'return '))();
const topics = {
  fluid_mechanics: ['Fluid Mechanics', 'ðŸ’§', '#60a5fa'],
  structures: ['Structures & Materials', 'ðŸ”§', '#a78bfa'],
  orbital_mechanics: ['Orbital Mechanics', 'ðŸ›¸', '#34d399'],
  propulsion: ['Propulsion', 'ðŸš€', '#f97316'],
  control_systems: ['Controls', 'ðŸŽ›ï¸', '#fb7185'],
  systems_engineering: ['Systems Engineering', 'ðŸ“', '#e879f9'],
  flight_mechanics: ['Flight Mechanics', 'âœˆï¸', '#fbbf24'],
};
const words = s => new Set(String(s).toLowerCase().replace(/\$\$?|\\\(|\\\)|\\[a-z]+/g, ' ').match(/[a-z]{5,}/g) || []);
const out = {}, suspicious = [];
for (const q of Q) {
  const base = { id: q.id, unit: q.subtopic, difficulty: q.difficulty };
  let item;
  if (q.type === 'multiple_choice') {
    item = { ...base, kind: 'mcq', prompt: q.question, choices: q.choices.map(c => c.text), answer: q.choices.findIndex(c => c.correct), explain: q.explanation };
    const qw = words(q.question + ' ' + q.choices.map(c => c.text).join(' ')), ew = words(q.explanation);
    const overlap = [...qw].filter(w => ew.has(w)).length;
    if (overlap === 0) suspicious.push(q.id);
  } else if (q.type === 'true_false') {
    item = { ...base, kind: 'tf', prompt: q.statement, answer: q.isTrue, explain: q.explanation };
  } else if (q.type === 'flashcard') {
    item = { ...base, kind: 'card', front: q.front, back: q.back };
  } else if (q.type === 'match') {
    item = { ...base, kind: 'match', prompt: q.instruction, pairs: q.pairs.map(p => [p.left, p.right]), explain: q.explanation };
  } else continue;
  (out[q.topic] ||= []).push(item);
}
fs.mkdirSync('content', { recursive: true });
for (const [id, items] of Object.entries(out)) {
  const [name, icon, color] = topics[id];
  fs.writeFileSync(`content/${id}.json`, JSON.stringify({ id, name, icon, color, items }, null, 1));
  console.log(id, items.length);
}
console.log('NO-OVERLAP (likely mismatched explanation):', suspicious.join(', ') || 'none');

