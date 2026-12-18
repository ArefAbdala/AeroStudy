import type { Item, Topic } from './types';
import { buildPath } from './content-build';

const files = import.meta.glob<Topic>('../content/*.json', { eager: true, import: 'default' });
const ORDER = ['aerodynamics', 'fluid_mechanics', 'flight_mechanics', 'propulsion', 'structures', 'orbital_mechanics', 'control_systems', 'systems_engineering'];

export const TOPICS: Topic[] = Object.values(files).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
export const ITEMS = new Map<string, Item>();
TOPICS.forEach(t => t.items.forEach(i => ITEMS.set(i.id, i)));

export const PATHS = new Map(TOPICS.map(t => [t.id, buildPath(t)]));
export const lessonsOf = (topicId: string) => (PATHS.get(topicId) ?? []).flatMap(u => u.lessons);
export const LIBRARY_DECKS = TOPICS.map(t => ({ id: `lib:${t.id}`, name: `${t.name} — key cards`, topicId: t.id, cards: t.items.filter(i => i.kind === 'card') }))
  .filter(d => d.cards.length);
