import { describe, it, expect } from 'vitest';
import { noteIdeas, ideasText, IDEAS_MAX, type IdeaLog } from '../src/lib/ideas';

const ok = (r: ReturnType<typeof noteIdeas>): IdeaLog => { if (!r.ok) throw new Error(r.error); return r.log; };
const start = () => ok(noteIdeas(undefined, { question: 'How might we fill the hall?', technique: 'Backcasting', ideas: [{ text: 'Free first night', by: 'user' }] }));

describe('the brainstorm record', () => {
  it('needs a question to start, and files ideas under the running technique', () => {
    expect(noteIdeas(undefined, { ideas: [{ text: 'x', by: 'user' }] })).toMatchObject({ ok: false });
    const log = ok(noteIdeas(start(), { technique: 'Reverse Brainstorming', ideas: [{ text: 'Lock the doors', by: 'coach' }] }));
    expect(log).toMatchObject({ stance: 'coach', techniques: ['Backcasting', 'Reverse Brainstorming'] });
    expect(log.ideas).toEqual([
      { text: 'Free first night', by: 'user', technique: 'Backcasting' },
      { text: 'Lock the doors', by: 'coach', technique: 'Reverse Brainstorming' },
    ]);
  });
  it('skips repeats, refuses overflow and a pick that is not there, and leaves the record alone', () => {
    const log = start();
    expect(noteIdeas(log, { ideas: [{ text: 'free first night ', by: 'user' }] })).toMatchObject({ ok: true, repeats: 1, log: { ideas: { length: 1 } } });
    expect(noteIdeas(log, { ideas: Array.from({ length: IDEAS_MAX }, (_, i) => ({ text: `i${i}`, by: 'user' as const })) })).toMatchObject({ ok: false });
    expect(noteIdeas(log, { picks: [{ n: 2 }] })).toMatchObject({ ok: false, error: expect.stringContaining('no idea 2') });
    expect(log.ideas).toHaveLength(1);
  });
  it('rewords the question in place, and drops the list only on restart', () => {
    expect(ok(noteIdeas(start(), { question: 'How might we sell out?' })).ideas).toHaveLength(1);
    expect(noteIdeas(start(), { restart: true })).toMatchObject({ ok: false });
    expect(ok(noteIdeas(start(), { restart: true, question: 'New' }))).toMatchObject({ question: 'New', ideas: [], techniques: [] });
  });
  it('lists everything while running and one line afterwards', () => {
    const log = ok(noteIdeas(start(), { picks: [{ n: 1, why: 'cheap' }] }));
    expect(ideasText(undefined, true)).toBe('');
    expect(ideasText(log, true)).toContain('1. Free first night (theirs)');
    expect(ideasText(log, false)).toBe('Kept from an earlier brainstorm on "How might we fill the hall?": 1 ideas, picked "Free first night" (cheap). Load brainstorm to reopen it.');
  });
});
