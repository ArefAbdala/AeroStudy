import { useMemo, useState } from 'preact/hooks';
import type { Item } from '../types';
import type { Grade } from '../srs';
import { Rich } from './Rich';
import { numericOk, parseNumber } from '../numeric';

export interface Outcome { correct: boolean; grade: Grade; }
const shuffle = <T,>(a: T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

/** One question with its own feedback panel. Calls onDone once the learner presses Continue. */
export function Question({ item, onDone }: { item: Item; onDone: (o: Outcome) => void }) {
  const [result, setResult] = useState<null | boolean>(null);
  const [out, setOut] = useState<Outcome | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  // After a wrong answer nothing is revealed until the learner asks.
  const [showSteps, setShowSteps] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const answer = (correct: boolean, grade?: Grade) => {
    // Using the hint caps a correct answer at "Hard" so spaced repetition brings it back sooner.
    const o: Outcome = { correct, grade: grade ?? (correct ? (hintOpen ? 1 : 2) : 0) };
    if (item.kind === 'card') { onDone(o); return; } // cards self-grade, no feedback panel
    setResult(correct); setOut(o);
  };
  const cont = () => out && onDone(out);
  const reveal = result === true || showAnswer; // may the UI show the right answer?
  const explain = 'explain' in item ? item.explain : '';
  const steps = 'steps' in item ? item.steps : [];
  const hint = 'hint' in item ? item.hint : '';

  return (
    <div class="q" data-item={item.id}>
      {item.kind === 'mcq' && <McqView item={item} answer={answer} locked={result !== null} reveal={reveal} />}
      {item.kind === 'tf' && <TfView item={item} answer={answer} locked={result !== null} reveal={reveal} />}
      {item.kind === 'card' && <CardView item={item} answer={answer} />}
      {item.kind === 'match' && <MatchView item={item} answer={answer} />}
      {item.kind === 'numeric' && <NumericView item={item} answer={answer} reveal={reveal} />}
      {result === null && hint && item.kind !== 'card' && (
        <div class="hint">
          {hintOpen
            ? <div class="hint-box" role="note"><b>Hint</b> <Rich text={hint} /></div>
            : <button type="button" class="btn ghost hint-btn" onClick={() => setHintOpen(true)}>💡 Show hint</button>}
        </div>
      )}
      {result !== null && item.kind !== 'card' && (
        <div class={`feedback ${result ? 'ok' : 'bad'}`} role="status">
          <b>{result ? 'Correct' : 'Not quite'}</b>
          {!result && !showSteps && !showAnswer && (
            <div class="ask">
              {steps.length > 0 && <button type="button" class="btn ghost" onClick={() => setShowSteps(true)}>Show steps</button>}
              <button type="button" class="btn ghost" onClick={() => setShowAnswer(true)}>Show answer</button>
            </div>
          )}
          {!result && showSteps && steps.length > 0 && (
            <div class="steps">
              <b>How to get the answer</b>
              <ol>{steps.map((st, n) => <li key={n}><Rich text={st} /></li>)}</ol>
              {!showAnswer && <button type="button" class="btn ghost" onClick={() => setShowAnswer(true)}>Show answer</button>}
            </div>
          )}
          {reveal && explain && <div class="explain"><Rich text={explain} /></div>}
          <button class="btn primary full" autofocus onClick={cont}>Continue</button>
        </div>
      )}
    </div>
  );
}

function McqView({ item, answer, locked, reveal }: { item: Extract<Item, { kind: 'mcq' }>; answer: (c: boolean) => void; locked: boolean; reveal: boolean }) {
  const order = useMemo(() => shuffle(item.choices.map((_, i) => i)), [item.id]);
  const [picked, setPicked] = useState<number | null>(null);
  return (<>
    <h2 class="prompt"><Rich text={item.prompt} /></h2>
    <div class="choices">
      {order.map((ci, n) => {
        const cls = picked === null ? '' : ci === picked ? (ci === item.answer ? 'right' : 'wrong') : reveal && ci === item.answer ? 'right' : '';
        return <button key={ci} class={`choice ${cls}`} disabled={locked} onClick={() => { setPicked(ci); answer(ci === item.answer); }}>
          <span class="key">{n + 1}</span><Rich text={item.choices[ci]} /></button>;
      })}
    </div>
  </>);
}
function TfView({ item, answer, locked, reveal }: { item: Extract<Item, { kind: 'tf' }>; answer: (c: boolean) => void; locked: boolean; reveal: boolean }) {
  const [picked, setPicked] = useState<boolean | null>(null);
  const cls = (v: boolean) => picked === null ? '' : v === picked ? (v === item.answer ? 'right' : 'wrong') : reveal && v === item.answer ? 'right' : '';
  return (<>
    <p class="kicker">True or false?</p>
    <h2 class="prompt"><Rich text={item.prompt} /></h2>
    <div class="tf">
      {[true, false].map(v => <button key={String(v)} class={`choice big ${cls(v)}`} disabled={locked} onClick={() => { setPicked(v); answer(v === item.answer); }}>{v ? 'True' : 'False'}</button>)}
    </div>
  </>);
}
function CardView({ item, answer }: { item: Extract<Item, { kind: 'card' }>; answer: (c: boolean, g?: Grade) => void }) {
  const [flipped, setFlipped] = useState(false);
  return (<>
    <p class="kicker">Recall, then flip</p>
    <button class={`flash ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(true)} aria-label="Reveal answer">
      <Rich text={flipped ? item.back : item.front} />
      {!flipped && <small class="dim">Tap to reveal</small>}
    </button>
    {flipped && <div class="grades">
      {([['Again', 0], ['Hard', 1], ['Good', 2], ['Easy', 3]] as const).map(([l, g]) =>
        <button key={g} class={`btn grade g${g}`} onClick={() => answer(g > 0, g)}>{l}</button>)}
    </div>}
  </>);
}
function MatchView({ item, answer }: { item: Extract<Item, { kind: 'match' }>; answer: (c: boolean) => void }) {
  const left = useMemo(() => shuffle(item.pairs.map((p, i) => ({ i, t: p[0] }))), [item.id]);
  const right = useMemo(() => shuffle(item.pairs.map((p, i) => ({ i, t: p[1] }))), [item.id]);
  const [sel, setSel] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [bad, setBad] = useState<string | null>(null);
  const [errors, setErrors] = useState(0);
  const pick = (side: 'l' | 'r', i: number) => {
    if (done.includes(i)) return;
    if (side === 'l') { setSel(i); return; }
    if (sel === null) return;
    if (sel === i) {
      const nd = [...done, i]; setDone(nd); setSel(null);
      if (nd.length === item.pairs.length) answer(errors === 0);
    } else { setErrors(e => e + 1); setBad(`r${i}`); setSel(null); setTimeout(() => setBad(null), 400); }
  };
  return (<>
    <h2 class="prompt"><Rich text={item.prompt} /></h2>
    <p class="dim small">Tap a term, then its match.</p>
    <div class="match">
      <div>{left.map(l => <button key={l.i} class={`chip ${done.includes(l.i) ? 'done' : sel === l.i ? 'sel' : ''}`} onClick={() => pick('l', l.i)}><Rich text={l.t} /></button>)}</div>
      <div>{right.map(r => <button key={r.i} class={`chip ${done.includes(r.i) ? 'done' : ''} ${bad === `r${r.i}` ? 'shake' : ''}`} onClick={() => pick('r', r.i)}><Rich text={r.t} /></button>)}</div>
    </div>
  </>);
}
function NumericView({ item, answer, reveal }: { item: Extract<Item, { kind: 'numeric' }>; answer: (c: boolean) => void; reveal: boolean }) {
  const [val, setVal] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const submit = (e: Event) => {
    e.preventDefault(); if (submitted) return;
    const n = parseNumber(val); if (n === null) return;
    setSubmitted(true); answer(numericOk(n, item.answer, item.tol));
  };
  return (<>
    <p class="kicker">Calculate</p>
    <h2 class="prompt"><Rich text={item.prompt} /></h2>
    <form class="numeric" onSubmit={submit}>
      <input inputMode="decimal" autoComplete="off" placeholder="Your answer" value={val} disabled={submitted} onInput={e => setVal((e.target as HTMLInputElement).value)} aria-label="Numeric answer" />
      <span class="units">{item.units}</span>
      <button class="btn primary" disabled={submitted || parseNumber(val) === null}>Check</button>
    </form>
    {submitted && reveal && <p class="dim small">Answer: <b>{item.answer}</b> {item.units} (&plusmn;{item.tol * 100}%)</p>}
  </>);
}

