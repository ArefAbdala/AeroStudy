export type Difficulty = 'easy' | 'medium' | 'hard';
interface Base { id: string; unit: string; difficulty: Difficulty; }
/** Every non-card question has a nudge (`hint`, must not give the answer away) and a worked path (`steps`) shown after a wrong answer. */
interface Guided { hint: string; steps: string[]; }
export interface Mcq extends Base, Guided { kind: 'mcq'; prompt: string; choices: string[]; answer: number; explain: string; }
export interface TrueFalse extends Base, Guided { kind: 'tf'; prompt: string; answer: boolean; explain: string; }
export interface Card extends Base { kind: 'card'; front: string; back: string; }
export interface Match extends Base, Guided { kind: 'match'; prompt: string; pairs: [string, string][]; explain: string; }
/** `tol` is relative tolerance (0.01 = ±1%). */
export interface Numeric extends Base, Guided { kind: 'numeric'; prompt: string; answer: number; tol: number; units: string; explain: string; }
export type Item = Mcq | TrueFalse | Card | Match | Numeric;

export interface Topic { id: string; name: string; icon: string; color: string; items: Item[]; }
export interface Lesson { id: string; topicId: string; unit: string; title: string; index: number; items: Item[]; }
export interface UnitPath { topicId: string; unit: string; title: string; lessons: Lesson[]; }

export interface SrsState { ease: number; interval: number; due: number; reps: number; lapses: number; }
export interface DeckCard { id: string; front: string; back: string; }
export interface Deck { id: string; name: string; cards: DeckCard[]; }
