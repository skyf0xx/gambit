import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { stubGoal } from '@gambit/core';
import { SectionBody } from '../src/components/Sections';
import { goalToIcs, goalDates } from '../src/lib/calendar';
import { nextMove } from '../src/lib/slips';
import { everyText } from '../src/lib/dates';
import type { Goal } from '../src/lib/types';

// A repeating task on the page, on the top-move card and in the calendar.
// The clock is fixed: "today" decides which occurrence a task is on.
beforeAll(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-11-05T10:00:00Z')); });
afterAll(() => { vi.useRealTimers(); });

const goal = (run: object): Goal => ({
  ...(stubGoal('Run a half marathon') as Goal),
  plan: {
    linesOfOperation: [{
      label: 'Train', focus: true, criticalPath: [],
      nextActions: [
        { action: 'Run 5k', who: 'me', when: '2026-11-02', every: 2, status: 'pending', ...run },
        { action: 'Book the race', who: 'me', when: '2026-11-20', status: 'pending' },
      ],
    }],
  },
} as Goal);
const page = (g: Goal) => renderToStaticMarkup(<SectionBody k="plan" data={g.plan} goalId="g1" editable />);

describe('repeating tasks', () => {
  it('says the interval in words', () => {
    expect([1, 2, 7, 14].map(everyText)).toEqual(['daily', 'every 2 days', 'weekly', 'every 2 weeks']);
  });

  it('shows an unticked occurrence as due, with its rhythm', () => {
    const html = page(goal({}));
    expect(html).toContain('every 2 days');
    expect(html).not.toContain('again');
    expect(nextMove(goal({}))?.action).toBe('Run 5k');
    expect(nextMove(goal({}))?.when).toBe('2026-11-04');
  });

  it('shows a ticked occurrence done until it comes round, with the streak', () => {
    const g = goal({ doneDates: ['2026-11-02', '2026-11-04'] });
    const html = page(g);
    expect(html).toContain('again tomorrow');
    expect(html).toContain('2 in a row');
    expect(html).toMatch(/data-box="plan\.linesOfOperation\.0\.nextActions\.0" data-checked=""/);
    // Done for now, so the top move is the next live one.
    expect(nextMove(g)?.action).toBe('Book the race');
  });

  it('exports one recurring calendar event from its first day', () => {
    const g = goal({ until: '2026-12-31' });
    expect(goalDates(g)[0]).toMatchObject({ date: '2026-11-02', every: 2, until: '2026-12-31' });
    expect(goalToIcs(g, 'g1')).toContain('RRULE:FREQ=DAILY;INTERVAL=2;UNTIL=20261231');
    expect(goalToIcs(goal({}), 'g1')).toContain('RRULE:FREQ=DAILY;INTERVAL=2\r\n');
  });
});
