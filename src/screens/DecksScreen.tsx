import { useState } from 'preact/hooks';
import { LIBRARY_DECKS } from '../content';
import { Rich } from '../components/Rich';
import { award, update, useStore } from '../store';
import { isDue, schedule, type Grade } from '../srs';
import type { Card, Deck, DeckCard } from '../types';

const uid = () => Math.random().toString(36).slice(2, 10);
const libCards = (id: string): DeckCard[] => (LIBRARY_DECKS.find(d => d.id === id)?.cards as Card[] | undefined)?.map(c => ({ id: c.id, front: c.front, back: c.back })) ?? [];
const srsKey = (deckId: string, c: DeckCard) => (deckId.startsWith('lib:') ? c.id : `deck:${deckId}:${c.id}`);

export function parseCsv(text: string): DeckCard[] {
  return text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(line => {
    const tab = line.indexOf('\t');
    const cut = tab >= 0 ? tab : line.indexOf(',');
    return cut > 0 ? { id: uid(), front: line.slice(0, cut).trim(), back: line.slice(cut + 1).trim() } : null;
  }).filter((c): c is DeckCard => !!c && !!c.front && !!c.back);
}

export function DecksScreen() {
  const s = useStore();
  const [name, setName] = useState('');
  const add = () => { const n = name.trim(); if (!n) return; const id = uid(); update(st => { st.decks.push({ id, name: n, cards: [] }); }); setName(''); location.hash = `#/deck/${id}`; };
  return (
    <div class="screen">
      <h1>Decks</h1>
      <h3 class="section">My decks</h3>
      {s.decks.length === 0 && <p class="dim">Make a deck for your own flashcards, such as a company's job description terms or your project talking points.</p>}
      {s.decks.map(d => <DeckRow key={d.id} id={d.id} name={d.name} cards={d.cards} />)}
      <form class="inline" onSubmit={e => { e.preventDefault(); add(); }}>
        <input placeholder="New deck name" value={name} onInput={e => setName((e.target as HTMLInputElement).value)} aria-label="New deck name" />
        <button class="btn primary" disabled={!name.trim()}>Create</button>
      </form>
      <h3 class="section">Library</h3>
      {LIBRARY_DECKS.map(d => <DeckRow key={d.id} id={d.id} name={d.name} cards={libCards(d.id)} />)}
    </div>
  );
}
function DeckRow({ id, name, cards }: { id: string; name: string; cards: DeckCard[] }) {
  const s = useStore();
  const due = cards.filter(c => isDue(s.srs[srsKey(id, c)])).length;
  const fresh = cards.filter(c => !s.srs[srsKey(id, c)]).length;
  return <a class="card row" href={`#/deck/${id}`}><div><b>{name}</b><div class="dim small">{cards.length} {cards.length === 1 ? "card" : "cards"} · {due} due · {fresh} new</div></div><span aria-hidden>›</span></a>;
}

export function DeckScreen({ id, study }: { id: string; study: boolean }) {
  const s = useStore();
  const lib = id.startsWith('lib:');
  const deck: Deck | undefined = lib ? { id, name: LIBRARY_DECKS.find(d => d.id === id)?.name ?? 'Library', cards: libCards(id) } : s.decks.find(d => d.id === id);
  if (!deck) return <div class="center-card"><p>Deck not found.</p><a class="btn primary" href="#/decks">Back</a></div>;
  if (study) return <Study deck={deck} />;
  return <DeckEditor deck={deck} readOnly={lib} />;
}

function DeckEditor({ deck, readOnly }: { deck: Deck; readOnly: boolean }) {
  const [front, setFront] = useState(''); const [back, setBack] = useState('');
  const [bulk, setBulk] = useState(''); const [showBulk, setShowBulk] = useState(false); const [msg, setMsg] = useState('');
  const mutate = (fn: (d: Deck) => void) => update(st => { const d = st.decks.find(x => x.id === deck.id); if (d) fn(d); });
  const addCard = () => { if (!front.trim() || !back.trim()) return; mutate(d => d.cards.push({ id: uid(), front: front.trim(), back: back.trim() })); setFront(''); setBack(''); };
  const csv = deck.cards.map(c => `${c.front.replace(/[\t\n]/g, ' ')}\t${c.back.replace(/[\t\n]/g, ' ')}`).join('\n');
  return (
    <div class="screen">
      <a class="dim small" href="#/decks">‹ Decks</a>
      <h1>{deck.name}</h1>
      <a class={`btn primary full ${deck.cards.length ? '' : 'disabled'}`} href={deck.cards.length ? `#/deck/${deck.id}/study` : undefined}>Study ({deck.cards.length})</a>
      {!readOnly && <>
        <form class="stack" onSubmit={e => { e.preventDefault(); addCard(); }}>
          <h3 class="section">Add a card</h3>
          <textarea rows={2} placeholder="Front (term or question). LaTeX works: \(F=ma\)" value={front} onInput={e => setFront((e.target as HTMLTextAreaElement).value)} aria-label="Front" />
          <textarea rows={2} placeholder="Back (answer)" value={back} onInput={e => setBack((e.target as HTMLTextAreaElement).value)} aria-label="Back" />
          <button class="btn secondary full" disabled={!front.trim() || !back.trim()}>Add card</button>
        </form>
        <button class="btn ghost" onClick={() => setShowBulk(!showBulk)}>{showBulk ? 'Hide' : 'Import / export'}</button>
        {showBulk && <div class="stack">
          <textarea rows={5} placeholder={'One card per line: front, back\n(or tab-separated, e.g. pasted from Quizlet/Sheets)'} value={bulk} onInput={e => setBulk((e.target as HTMLTextAreaElement).value)} aria-label="Bulk import" />
          <div class="inline">
            <button class="btn secondary" disabled={!bulk.trim()} onClick={() => { const cs = parseCsv(bulk); mutate(d => d.cards.push(...cs)); setMsg(`Imported ${cs.length} cards.`); setBulk(''); }}>Import</button>
            <button class="btn secondary" disabled={!csv} onClick={async () => { try { await navigator.clipboard.writeText(csv); setMsg('Copied as tab-separated text.'); } catch { setBulk(csv); setMsg('Copy blocked; text placed above.'); } }}>Copy all</button>
          </div>
          {msg && <p class="dim small" role="status">{msg}</p>}
          <button class="btn danger" onClick={() => { if (confirm(`Delete "${deck.name}" and its ${deck.cards.length} cards?`)) { update(st => { st.decks = st.decks.filter(d => d.id !== deck.id); }); location.hash = '#/decks'; } }}>Delete deck</button>
        </div>}
      </>}
      <h3 class="section">Cards</h3>
      {deck.cards.map(c => (
        <div key={c.id} class="card cardrow">
          <div><div><Rich text={c.front} /></div><div class="dim small"><Rich text={c.back} /></div></div>
          {!readOnly && <button class="icon-btn" aria-label="Delete card" onClick={() => mutate(d => { d.cards = d.cards.filter(x => x.id !== c.id); })}>🗑</button>}
        </div>))}
    </div>
  );
}

const norm = (s: string) => s.toLowerCase().replace(/\\\(|\\\)|\$/g, '').replace(/[^a-z0-9.\u00b0\s-]/g, ' ').replace(/\s+/g, ' ').trim();
function Study({ deck }: { deck: Deck }) {
  const s = useStore();
  const [mode, setMode] = useState<'flip' | 'write' | null>(null);
  const [queue, setQueue] = useState<DeckCard[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [typed, setTyped] = useState('');
  const [stats, setStats] = useState({ n: 0, good: 0 });
  const start = (m: 'flip' | 'write') => {
    const due = deck.cards.filter(c => isDue(s.srs[srsKey(deck.id, c)]));
    const fresh = deck.cards.filter(c => !s.srs[srsKey(deck.id, c)]);
    let q = [...due, ...fresh.slice(0, 10)].slice(0, 20);
    if (!q.length) q = [...deck.cards].sort(() => Math.random() - 0.5).slice(0, 15); // nothing due: free practice, still schedules
    setQueue(q); setMode(m);
  };
  if (!mode) return (
    <div class="center-card">
      <h2>{deck.name}</h2>
      <p class="dim">Choose how to study. Due and new cards come first.</p>
      <button class="btn primary full" onClick={() => start('flip')}>Flip cards</button>
      <button class="btn secondary full" onClick={() => start('write')}>Write the answer</button>
      <a class="btn ghost full" href={`#/deck/${deck.id}`}>Back</a>
    </div>);
  const card = queue[0];
  if (!card) return (
    <div class="center-card"><div class="big-emoji">✅</div><h2>Session complete</h2>
      <p class="dim">{stats.good}/{stats.n} recalled.</p>
      <a class="btn primary full" href={`#/deck/${deck.id}`}>Done</a></div>);
  const grade = (g: Grade) => {
    update(st => { const k = srsKey(deck.id, card); st.srs[k] = schedule(st.srs[k], g); });
    award(g > 0 ? 3 : 1);
    setStats(x => ({ n: x.n + 1, good: x.good + (g > 0 ? 1 : 0) }));
    // "Again" puts the card back near the end of this session.
    setQueue(q => g === 0 ? [...q.slice(1), card] : q.slice(1));
    setFlipped(false); setTyped('');
  };
  const match = flipped && mode === 'write' && norm(typed) === norm(card.back);
  return (
    <div class="run">
      <div class="run-top">
        <a class="icon-btn" href={`#/deck/${deck.id}`} aria-label="Stop">✕</a>
        <div class="bar"><i style={{ width: `${(stats.n / (stats.n + queue.length)) * 100}%` }} /></div>
        <span class="dim small">{queue.length} left</span>
      </div>
      <p class="kicker">{mode === 'write' ? 'Type the answer' : 'Recall, then flip'}</p>
      <button class={`flash ${flipped ? 'flipped' : ''}`} disabled={mode === 'write' && !flipped} onClick={() => setFlipped(true)}>
        <Rich text={flipped && mode === 'flip' ? card.back : card.front} />
        {!flipped && mode === 'flip' && <small class="dim">Tap to reveal</small>}
      </button>
      {mode === 'write' && !flipped && (
        <form class="stack" onSubmit={e => { e.preventDefault(); setFlipped(true); }}>
          <input autofocus placeholder="Your answer" value={typed} onInput={e => setTyped((e.target as HTMLInputElement).value)} aria-label="Your answer" />
          <button class="btn primary full">Check</button>
        </form>)}
      {mode === 'write' && flipped && <div class={`feedback ${match ? 'ok' : ''}`}><b>{match ? 'Matches!' : 'Compare:'}</b><div class="explain"><Rich text={card.back} /></div>{typed && !match && <div class="dim small">You wrote: {typed}</div>}</div>}
      {flipped && <div class="grades">
        {([['Again', 0], ['Hard', 1], ['Good', 2], ['Easy', 3]] as const).map(([l, g]) => <button key={g} class={`btn grade g${g}`} onClick={() => grade(g)}>{l}</button>)}
      </div>}
    </div>
  );
}
