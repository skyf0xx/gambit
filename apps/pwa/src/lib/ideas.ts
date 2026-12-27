// The record of a brainstorm. Chat keeps only the newest turns, so a long
// session's early ideas would be gone by the time it narrows. The note_ideas
// tool (lib/tools.ts) keeps every idea here instead, on the chat record: the
// state block shows the model the numbered list, and the picker shows the
// user the same list to tick. It never touches the goal.

/** coach: the user does the thinking. partner: trade ideas. for_me: the
 * advisor does it. group: the user runs it with other people. */
export const STANCES = ['coach', 'partner', 'for_me', 'group'] as const;
export type Stance = (typeof STANCES)[number];

export interface Idea {
  text: string;
  /** Whose idea it is, so a short list never passes off one as the other's. */
  by: 'user' | 'coach';
  /** The technique running when it came up. */
  technique?: string;
}
export interface IdeaLog {
  question: string;
  stance: Stance;
  /** Techniques in the order they ran; the last is running now. */
  techniques: string[];
  ideas: Idea[];
  /** The short list: 1-based idea numbers, and why each was kept. */
  picks: { n: number; why?: string }[];
}
export interface IdeaNote {
  question?: string;
  restart?: boolean;
  stance?: Stance;
  technique?: string;
  ideas?: { text: string; by: 'user' | 'coach' }[];
  picks?: { n: number; why?: string }[];
}

export const IDEAS_MAX = 80;
export const PICKS_MAX = 3;

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Fold one note into the record. Pure: a refused note changes nothing. */
export function noteIdeas(log: IdeaLog | undefined, note: IdeaNote): { ok: true; log: IdeaLog; repeats: number } | { ok: false; error: string } {
  const question = note.question?.trim();
  if (!question && (!log || note.restart)) return { ok: false, error: 'a new brainstorm needs its question' };
  const base: IdeaLog = !log || note.restart ? { question: question!, stance: 'coach', techniques: [], ideas: [], picks: [] } : log;
  const technique = note.technique?.trim();
  const techniques = technique && !same(base.techniques.at(-1) ?? '', technique) ? [...base.techniques, technique] : base.techniques;

  const ideas = [...base.ideas];
  let repeats = 0;
  for (const i of note.ideas ?? []) {
    if (ideas.some((x) => same(x.text, i.text))) { repeats++; continue; }
    ideas.push({ text: i.text.trim(), by: i.by, ...(techniques.length ? { technique: techniques.at(-1) } : {}) });
  }
  if (ideas.length > IDEAS_MAX) return { ok: false, error: `the list holds ${IDEAS_MAX} ideas and has ${base.ideas.length}; narrow down before adding more` };

  const picks = note.picks ?? base.picks;
  const off = picks.find((p) => p.n < 1 || p.n > ideas.length);
  if (off) return { ok: false, error: `there is no idea ${off.n}; the list has ${ideas.length}` };
  return { ok: true, repeats, log: { question: question ?? base.question, stance: note.stance ?? base.stance, techniques, ideas, picks } };
}

/** The state-block lines for a kept brainstorm: the whole list while the
 * skill runs, otherwise one line saying what it holds. */
export function ideasText(log: IdeaLog | undefined, running: boolean): string {
  if (!log) return '';
  const picks = log.picks.map((p) => `"${log.ideas[p.n - 1].text}"${p.why ? ` (${p.why})` : ''}`).join('; ');
  if (!running) return `Kept from an earlier brainstorm on "${log.question}": ${log.ideas.length} ideas${picks ? `, picked ${picks}` : ', none picked yet'}. Load brainstorm to reopen it.`;
  return [
    `Brainstorm on "${log.question}", stance ${log.stance}. Techniques run: ${log.techniques.join(', ') || 'none yet'}. For a different question, note_ideas with restart: true.`,
    log.ideas.length ? `Ideas so far:\n${log.ideas.map((i, n) => `${n + 1}. ${i.text} (${i.by === 'user' ? 'theirs' : 'yours'})`).join('\n')}` : 'No ideas yet.',
    picks ? `Picked: ${picks}.` : '',
  ].filter(Boolean).join('\n');
}
