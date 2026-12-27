import { describe, it, expect, vi } from 'vitest';
import { coldRead, coldReadTool } from '../src/lib/coldread';

const model = {} as never;
const brief = { target: 'Ask Priya for two weeks.', purpose: 'A message to the landlord.', settled: ['No lawyers'] };

describe('cold_read', () => {
  it('gives each reader the draft and its own method, and none of the others', async () => {
    const generate = vi.fn(async (_: { prompt: string }) => ({ text: 'Findings', usage: { inputTokens: 5 } }));
    const onUsage = vi.fn();
    const r = await coldRead(model, brief, ['Red Team', 'Pre-mortem Analysis'], { generate: generate as never, onUsage });
    expect(r).toMatchObject({ ok: true, readers: [{ method: 'Red Team', text: 'Findings' }, { method: 'Pre-mortem Analysis' }] });
    const prompts = generate.mock.calls.map(([c]) => c.prompt);
    expect(prompts[0]).toContain(brief.target);
    expect(prompts[0]).toContain('- No lawyers');
    expect(prompts[0]).toContain('Red Team');
    expect(prompts[0]).not.toContain('Pre-mortem');
    expect(onUsage).toHaveBeenCalledTimes(2);
  });
  it('keeps the readers that answered, and fails only when none did', async () => {
    let n = 0;
    const flaky = (async () => { if (n++) throw new Error('quota'); return { text: 'ok', usage: {} }; }) as never;
    expect(await coldRead(model, brief, ['Red Team', 'Pre-mortem Analysis'], { generate: flaky })).toMatchObject({ ok: true, readers: [{ text: 'ok' }, { error: 'quota' }] });
    expect(await coldRead(model, brief, ['Red Team'], { generate: (async () => { throw new Error('quota'); }) as never })).toMatchObject({ ok: false });
    expect(await coldRead(model, brief, ['nope'], { generate: flaky })).toMatchObject({ ok: false, error: expect.stringContaining('nope') });
  });
  it('is refused outside elicit', async () => {
    const t = coldReadTool(model, { active: () => 'plan' }) as unknown as { execute: (i: object, o: object) => Promise<object> };
    expect(await t.execute({ ...brief, methods: ['Red Team'] }, {})).toMatchObject({ ok: false, error: expect.stringContaining('elicit') });
  });
});
