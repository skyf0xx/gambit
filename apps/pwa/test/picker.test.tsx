import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { replySchema } from '../src/lib/tools';
import { ReplyView } from '../src/components/Reply';
import { MethodPicker } from '../src/components/MethodPicker';
import { methods, techniques } from '../src/lib/skills';
import { pickerGroups, pickMessage, categoryLabel } from '../src/lib/picker';

const reply = { say: 'Here is where it looks weak.', bottomLine: 'Which push first?', kind: 'decision' as const, options: ['Red Team', 'Done'] };

describe('method picker', () => {
  it('lays out the whole catalog in order: methods by direction, techniques by category', () => {
    const m = pickerGroups('methods');
    expect(m.map(([d]) => d)).toEqual(['wrong', 'missing', 'premise', 'simplify', 'future', 'other-side']);
    expect(m.flatMap(([, xs]) => xs)).toHaveLength(methods.length);
    const tq = pickerGroups('techniques');
    expect(tq[0][0]).toBe(techniques[0].category);
    expect(tq.flatMap(([, xs]) => xs)).toHaveLength(techniques.length);
    expect(categoryLabel('speculative_future')).toBe('Speculative future');
  });

  it('turns picks into the message the skill reads', () => {
    expect(pickMessage('methods', ['Red Team', 'Pre-mortem Analysis'])).toBe('Run these methods: Red Team, Pre-mortem Analysis');
    expect(pickMessage('techniques', ['Backcasting', 'Reverse Brainstorming'])).toBe("Let's brainstorm with: Backcasting, Reverse Brainstorming");
  });

  it('offers See all strategies only on a live reply that carries a picker', () => {
    expect(replySchema.safeParse({ ...reply, picker: 'methods' }).success).toBe(true);
    expect(replySchema.safeParse({ ...reply, picker: 'skills' }).success).toBe(false);
    expect(renderToStaticMarkup(<ReplyView reply={{ ...reply, picker: 'methods' }} onPick={() => {}} />)).toContain('See all strategies');
    expect(renderToStaticMarkup(<ReplyView reply={{ ...reply, picker: 'methods' }} />)).not.toContain('See all strategies');
    expect(renderToStaticMarkup(<ReplyView reply={reply} onPick={() => {}} />)).not.toContain('See all strategies');
  });

  it('renders each catalog on its sheet', () => {
    const m = renderToStaticMarkup(<MethodPicker kind="methods" onSend={() => {}} onClose={() => {}} />);
    expect(m).toContain('Pressure-test methods');
    expect(m).toContain('Red Team');
    expect(m).toContain('0 of 3 picked');
    expect(m).toContain('Pick up to 3 methods to use.');
    expect(m).not.toContain('type="search"');
    const tq = renderToStaticMarkup(<MethodPicker kind="techniques" onSend={() => {}} onClose={() => {}} />);
    expect(tq).toContain('Pick up to 4 techniques to use.');
    expect(tq).toContain('Backcasting');
    expect(tq).toContain('Brain Writing Round Robin');
  });

  it('opens a brainstorm\'s own ideas, once there are any', () => {
    const log = { question: 'q', stance: 'coach' as const, techniques: ['Backcasting'], picks: [], ideas: [{ text: 'Free first night', by: 'user' as const, technique: 'Backcasting' }, { text: 'Lock the doors', by: 'coach' as const }] };
    const r = { ...reply, picker: 'ideas' as const };
    expect(renderToStaticMarkup(<ReplyView reply={r} ideas={log} onPick={() => {}} />)).toContain('See all ideas');
    expect(renderToStaticMarkup(<ReplyView reply={r} onPick={() => {}} />)).not.toContain('See all');
    const sheet = renderToStaticMarkup(<MethodPicker kind="ideas" ideas={log} onSend={() => {}} onClose={() => {}} />);
    expect(sheet).toContain('Free first night');
    expect(sheet).toContain('Backcasting');
    expect(sheet).toContain('0 of 3 picked');
    expect(pickMessage('ideas', ['Free first night'])).toBe('I\'d keep these ideas: “Free first night”');
  });
});
