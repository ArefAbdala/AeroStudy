import { useEffect, useState } from 'preact/hooks';
import { PathScreen } from './screens/PathScreen';
import { LessonScreen } from './screens/LessonScreen';
import { ReviewScreen } from './screens/ReviewScreen';
import { DecksScreen, DeckScreen } from './screens/DecksScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { liveStreak, useStore, xpToday } from './store';
import { isDue } from './srs';

function useRoute() {
  const [h, setH] = useState(location.hash || '#/');
  useEffect(() => { const f = () => { setH(location.hash || '#/'); window.scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return h.replace(/^#/, '').split('/').filter(Boolean).map(decodeURIComponent);
}

export function App() {
  const s = useStore();
  const [r0, r1, r2] = useRoute();
  const immersive = r0 === 'lesson' || (r0 === 'deck' && r2 === 'study');
  const dueN = Object.values(s.srs).filter(v => isDue(v)).length;
  const tab = r0 === 'review' ? 'review' : r0 === 'decks' || r0 === 'deck' ? 'decks' : r0 === 'me' ? 'me' : 'path';
  let body;
  if (r0 === 'lesson') body = <LessonScreen key={r1} id={r1} />;
  else if (r0 === 'review') body = <ReviewScreen />;
  else if (r0 === 'decks') body = <DecksScreen />;
  else if (r0 === 'deck') body = <DeckScreen key={`${r1}${r2}`} id={r1} study={r2 === 'study'} />;
  else if (r0 === 'me') body = <ProfileScreen />;
  else body = <PathScreen />;
  return (
    <div class="app">
      {!immersive && (
        <header class="top">
          <a class="logo" href="#/">Aero<span>Study</span></a>
          <span class="pill" title="Daily XP goal">⚡ {xpToday(s)}/{s.goal}</span>
          <span class="pill fire" title="Streak">🔥 {liveStreak(s)}</span>
          <span class="pill" title="Hearts">❤️ {s.hearts}</span>
        </header>)}
      <main id="main">{body}</main>
      {!immersive && (
        <nav class="tabbar" aria-label="Main">
          {([['path', '#/', '🗺️', 'Path'], ['review', '#/review', '🧠', 'Review'], ['decks', '#/decks', '🗂️', 'Decks'], ['me', '#/me', '📈', 'Progress']] as const).map(([k, href, ic, l]) =>
            <a key={k} href={href} class={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined}><span aria-hidden>{ic}</span>{l}{k === 'review' && dueN > 0 && <b class="badge">{dueN > 99 ? '99+' : dueN}</b>}</a>)}
        </nav>)}
    </div>
  );
}
