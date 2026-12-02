import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { SectionBody, PeopleBody } from '../src/components/Sections';
import type { Goal } from '../src/lib/types';

// The power map on the page: stakeholders in layers, the opposing centre of
// gravity on the systems card, and the plan's dilemmas side by side.

const sh = (name: string, extra: Record<string, unknown> = {}) => ({ name, power: 'high', stanceCurrent: 'against', stanceTarget: 'neutral', via: 'records', ...extra });

describe('the power map', () => {
  it('reads the others in layers, front first, with the unproven ones in pencil', () => {
    const html = renderToStaticMarkup(
      <PeopleBody
        goalId="g1"
        people={[]}
        stakeholders={[
          sh('Lenders', { layer: 'puppeteer', evidence: 'reported' }),
          sh('Committee', { layer: 'front', evidence: 'documented', reliesOn: ['Treasury'] }),
          sh('Treasury', { layer: 'handler', evidence: 'documented' }),
          sh('Press'),
        ]}
      />,
    );
    const at = (s: string) => html.indexOf(s);
    expect(at('Out front')).toBeLessThan(at('Committee'));
    expect(at('Committee')).toBeLessThan(at('Behind them'));
    expect(at('Behind them')).toBeLessThan(at('Treasury'));
    expect(at('Treasury')).toBeLessThan(at('Behind it all'));
    expect(at('Behind it all')).toBeLessThan(at('Lenders'));
    expect(at('Lenders')).toBeLessThan(at('Also has a say'));
    expect(at('Also has a say')).toBeLessThan(at('Press'));
    expect(html).toMatch(/class="font-medium pencil">Lenders/);
    expect(html).toMatch(/class="font-medium text-ink">Committee/);
    expect(html).toContain('reported, not yet on record');
  });

  it('keeps a flat map flat', () => {
    const html = renderToStaticMarkup(<PeopleBody goalId="g1" people={[]} stakeholders={[sh('Press'), sh('Council')]} />);
    expect(html).not.toContain('Out front');
    expect(html).not.toContain('Also has a say');
  });

  it('shows what the other side rests on, who supplies each part, and which can give', () => {
    const notes = {
      schwerpunkt: 'Tender secrecy', confidence: 'moderate', topFindings: [], lastReviewed: '2026-10-01',
      cog: { of: 'Ruling coalition', label: 'Buying loyalty', requirements: [{ label: 'Tender money', heldBy: 'Treasury', vulnerable: true }, { label: 'Loyal police', vulnerable: false }] },
    };
    const html = renderToStaticMarkup(<SectionBody k="systemsNotes" data={notes} goalId="g1" editable />);
    expect(html).toContain('What Ruling coalition rests on');
    expect(html).toContain('from Treasury');
    expect((html.match(/can give/g) ?? []).length).toBe(1);
  });
});

describe('the dilemma grid', () => {
  const fork = (event: string, response: string, action: string) => ({ action, who: 'me', status: 'pending', if: { event, response } });
  const line = (label: string, hits: string | undefined, forks: unknown[]) => ({
    label, ...(hits ? { hits, leverage: 'information' } : {}), criticalPath: [],
    nextActions: [{ action: `${label} first move`, who: 'me', when: '2026-10-09', status: 'pending' }, ...forks],
  });
  const plan = (lines: unknown[]) => ({ linesOfOperation: lines }) as NonNullable<Goal['plan']>;

  it('lays two or more dilemma lines side by side, one column per response', () => {
    const html = renderToStaticMarkup(
      <SectionBody
        k="plan"
        data={plan([
          line('Tender list', 'Tender money', [fork('researchers sued', 'repress', 'Publish the court filings')]),
          line('Boycott', 'Funders', [fork('a joint task force offered', 'coopt', 'Attend in public on conditions')]),
          line('Office', undefined, []),
        ])}
        goalId="g1"
        editable
      />,
    );
    expect(html).toContain('Dilemmas');
    expect(html).toContain('they crack down');
    expect(html).toContain('Publish the court filings');
    expect(html).toContain('Attend in public on conditions');
    // Five responses, two rows: each row has one answer and four empty cells.
    expect((html.match(/no answer yet/g) ?? []).length).toBe(8);
    // A line that isn't a dilemma has no row.
    expect((html.match(/<tr/g) ?? []).length).toBe(3);
    expect(html).toContain('hits Tender money');
  });

  it('draws no grid for a single dilemma line', () => {
    const html = renderToStaticMarkup(
      <SectionBody k="plan" data={plan([line('Tender list', 'Tender money', []), line('Office', undefined, [])])} goalId="g1" editable />,
    );
    expect(html).not.toContain('Dilemmas');
  });
});
