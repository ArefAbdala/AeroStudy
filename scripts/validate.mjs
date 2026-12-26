// Content validator: run in CI and before every build. Fails on any malformed or duplicate item.
import fs from 'node:fs';
const errors = [];
const ids = new Set();
const err = (id, msg) => errors.push(`${id}: ${msg}`);
const files = fs.readdirSync('content').filter(f => f.endsWith('.json'));
let total = 0;
for (const f of files) {
  const t = JSON.parse(fs.readFileSync(`content/${f}`, 'utf8'));
  for (const k of ['id', 'name', 'icon', 'color']) if (!t[k]) err(f, `topic missing ${k}`);
  if (t.id + '.json' !== f) err(f, 'topic id must match filename');
  for (const i of t.items) {
    total++;
    if (ids.has(i.id)) err(i.id, 'duplicate id'); ids.add(i.id);
    if (!i.unit) err(i.id, 'missing unit');
    if (!['easy', 'medium', 'hard'].includes(i.difficulty)) err(i.id, 'bad difficulty');
    const text = (k) => typeof i[k] === 'string' && i[k].trim().length > 0 || err(i.id, `missing ${k}`);
    if (i.kind !== 'card') {
      text('hint');
      if (!Array.isArray(i.steps) || i.steps.length < 2 || i.steps.some(x => typeof x !== 'string' || !x.trim())) err(i.id, 'steps must be >=2 non-empty strings');
    }
    switch (i.kind) {
      case 'mcq':
        text('prompt'); text('explain');
        if (!Array.isArray(i.choices) || i.choices.length < 2) err(i.id, 'needs >=2 choices');
        else {
          if (!Number.isInteger(i.answer) || i.answer < 0 || i.answer >= i.choices.length) err(i.id, 'answer index out of range');
          if (new Set(i.choices).size !== i.choices.length) err(i.id, 'duplicate choices');
        } break;
      case 'tf': text('prompt'); text('explain'); if (typeof i.answer !== 'boolean') err(i.id, 'answer must be boolean'); break;
      case 'card': text('front'); text('back'); break;
      case 'match':
        text('prompt'); text('explain');
        if (!Array.isArray(i.pairs) || i.pairs.length < 2 || i.pairs.some(p => p.length !== 2)) err(i.id, 'pairs must be [left,right] x>=2');
        else if (new Set(i.pairs.map(p => p[1])).size !== i.pairs.length) err(i.id, 'duplicate right-hand sides');
        break;
      case 'numeric':
        text('prompt'); text('explain');
        if (typeof i.answer !== 'number' || !Number.isFinite(i.answer)) err(i.id, 'answer must be a number');
        if (typeof i.tol !== 'number' || i.tol <= 0 || i.tol > 0.1) err(i.id, 'tol must be in (0, 0.1]');
        if (typeof i.units !== 'string') err(i.id, 'units must be a string (use "" if dimensionless)');
        break;
      default: err(i.id, `unknown kind ${i.kind}`);
    }
  }
}
if (errors.length) { console.error(`Content validation failed (${errors.length}):\n - ` + errors.join('\n - ')); process.exit(1); }
console.log(`Content OK: ${total} items in ${files.length} topics.`);
