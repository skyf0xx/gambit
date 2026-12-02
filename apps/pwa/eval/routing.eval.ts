import { describe, it, expect, afterAll } from 'vitest';
import { generateText, isStepCount, tool, type ToolSet } from 'ai';
import { z } from 'zod';
import { stubGoal, writeSection } from '@gambit/core';
import { PREAMBLE, buildStore, bundledFiles, skillIndexText } from '../src/lib/skills';
import { flowText } from '../src/lib/agent';
import { makeModel, PROVIDERS, type ProviderKind } from '../src/lib/providers';
import type { Goal } from '../src/lib/types';

// The routing check: real goal openings sent to a real model with Gambit's
// own system prompt, recording which skill it loads first. It guards the
// risk that grows with every skill and pack: the advisor reaching for the
// wrong one. It calls a paid API, so it runs only when asked:
//
//   GAMBIT_EVAL_PROVIDER=anthropic GAMBIT_EVAL_KEY=sk-... npm run routing -w @gambit/pwa
//
// GAMBIT_EVAL_PROVIDER is google (default), anthropic, openai or custom;
// GAMBIT_EVAL_MODEL overrides the provider's default model, and
// GAMBIT_EVAL_BASE_URL sets a custom endpoint. Without a key, it skips.

const key = process.env.GAMBIT_EVAL_KEY;
const kind = (process.env.GAMBIT_EVAL_PROVIDER ?? 'google') as ProviderKind;
const DAY = '2026-11-05';

const store = buildStore(bundledFiles, 'eval');

/** A goal past intake, with a plan on the go, marked with the packs given. */
function defined(goal: string, domains: string[] = []): Goal {
  let g = stubGoal(goal) as Goal;
  const write = (k: string, v: unknown) => {
    const r = writeSection(g, k, v, `${DAY}T09:00:00Z`, DAY);
    if (!r.ok) throw new Error(`${k}: ${JSON.stringify(r.errors)}`);
    g = r.goal as Goal;
  };
  write('successCriteria', [{ text: 'It is done and it holds', kind: 'control' }]);
  write('deadline', '2027-04-01');
  if (domains.length) write('domains', domains);
  write('plan', {
    linesOfOperation: [{
      label: 'Main line', focus: true, criticalPath: [],
      nextActions: [
        { id: 'first', action: 'Do the first concrete thing', who: 'me', when: '2026-11-10' },
        { action: 'Rethink the approach', who: 'me', if: { event: 'no progress at all', by: '2026-12-15' } },
      ],
    }],
  });
  return g;
}

interface Case { say: string; goal: Goal; expect: string[] }

/** One opening each; `expect` lists every skill that is a right first load. */
const CASES: Case[] = [
  { say: 'I want to run a half marathon in April.', goal: stubGoal('Run a half marathon') as Goal, expect: ['intake', 'onboard'] },
  { say: 'Where do I stand right now, in plain words?', goal: defined('Open a bakery'), expect: ['brief'] },
  { say: 'What should I focus on first?', goal: defined('Open a bakery'), expect: ['strategy'] },
  { say: 'Quick updates: the landlord replied, the oven quote doubled, and Priya can only do weekends now.', goal: defined('Open a bakery'), expect: ['sitrep'] },
  { say: 'I did the first thing on my list today.', goal: defined('Open a bakery'), expect: ['plan'] },
  { say: 'Should I sign the lease on the small shop or keep looking for a bigger one?', goal: defined('Open a bakery'), expect: ['decide', 'options'] },
  { say: 'Help me brainstorm ways to get my first fifty customers in the door.', goal: defined('Open a bakery'), expect: ['brainstorm'] },
  { say: 'Imagine this has failed by April. Why did it fail?', goal: defined('Open a bakery'), expect: ['premortem'] },
  { say: 'How many hours a week can I really put into this, alongside my job?', goal: defined('Open a bakery'), expect: ['capacity'] },
  { say: 'I meet the landlord on Friday to talk the rent down. Help me prepare.', goal: defined('Open a bakery'), expect: ['negotiate'] },
  { say: 'Who exactly is my bakery for, and why would they pick it over the supermarket?', goal: defined('Open a bakery', ['business']), expect: ['positioning'] },
  // Unmarked pack: loading the pack skill (refused, which prompts tagging) or tagging first are both right.
  { say: 'What should I charge for a loaf?', goal: defined('Open a bakery'), expect: ['pricing', 'intake'] },
  { say: "We've got ten paying customers now. Why did they switch to us from what they used before?", goal: defined('Open a bakery', ['business']), expect: ['positioning'] },
  { say: 'An angel sent me a SAFE with a $4M cap. What should I push back on?', goal: defined('Raise a seed round for my app', ['business']), expect: ['negotiate'] },
  { say: 'What can we realistically win from the council about the bus route?', goal: defined('Save the 42 bus route', ['activism']), expect: ['demands'] },
  { say: 'The MPs vote for whatever the Treasury wants. Who is really behind this tax bill?', goal: defined('Stop the new fuel tax', ['activism']), expect: ['power'] },
  { say: 'We keep marching and nothing changes. How do we put real pressure on them from several sides at once?', goal: defined('Stop the new fuel tax', ['activism']), expect: ['campaign'] },
  { say: 'Most people agree with us but they will never come to a march. What can they actually do?', goal: defined('Stop the new fuel tax', ['activism']), expect: ['ladder'] },
  { say: 'Play it out: if we launch the boycott, what will the company do, and then what do we do?', goal: defined('Win a living wage at the depot'), expect: ['wargame'] },
  { say: "I've sent sixty applications on job boards and heard back from two. What am I doing wrong?", goal: defined('Land a product analyst job', ['work']), expect: ['jobsearch'] },
  { say: "I'm a designer and I've wanted out for two years, but I don't know what I'd do instead.", goal: defined('Find work I want to do', ['work']), expect: ['career'] },
  { say: 'I need to hire my first salesperson and I have no idea how to pick one.', goal: defined('Grow the studio to a team of three', ['work']), expect: ['hiring'] },
  { say: "My cofounder hasn't pulled their weight for months and I keep putting off talking to them.", goal: defined('Ship version two by March', ['work']), expect: ['conversation'] },
  { say: 'Write the launch email for the new planner. Most of the list has never heard of it.', goal: defined('Sell 500 planners by spring', ['business']), expect: ['comms'] },
  { say: "I've lifted three times a week for months and my squat hasn't moved. Build me a proper program.", goal: defined('Squat 100 kg by summer', ['health']), expect: ['training'] },
  { say: 'I keep meaning to stretch every morning, and after a few days I always stop. How do I make it stick?', goal: defined('Stretch every morning', ['health']), expect: ['habits'] },
  { say: "I play guitar an hour a day but I'm not getting any better.", goal: defined('Play two songs at an open mic', ['health']), expect: ['practice'] },
];

/** The tools the routing turn sees: load_skill records the pick and stops
 * the turn; the rest are inert, so a model that answers first is caught. */
function routingTools(picked: string[]): ToolSet {
  const inert = { ok: false, error: 'not available in the routing check' };
  return {
    load_skill: tool({ description: 'Load a Gambit skill by name (see the skill index) and make it the active skill.', inputSchema: z.object({ name: z.string() }), execute: async ({ name }) => { picked.push(name); return { ok: true }; } }),
    reply: tool({ description: 'End every turn with exactly one call to this. It is the only part of your turn the user sees.', inputSchema: z.object({ say: z.string(), bottomLine: z.string(), kind: z.string() }), execute: async () => ({ ok: true }) }),
    get_goal: tool({ description: 'Read the current goal record.', inputSchema: z.object({}), execute: async () => inert }),
  };
}

const results: { say: string; expect: string[]; got: string }[] = [];

describe.skipIf(!key)(`routing (${kind})`, () => {
  const model = key ? makeModel({ kind, model: process.env.GAMBIT_EVAL_MODEL || PROVIDERS[kind].defaultModel, baseURL: process.env.GAMBIT_EVAL_BASE_URL }, key) : null!;

  it.each(CASES)('$say', async ({ say, goal, expect: want }) => {
    const picked: string[] = [];
    const state = [`# Current goal state (today ${DAY})`, JSON.stringify(goal), flowText(store, {}, goal, DAY)].join('\n');
    await generateText({
      model,
      instructions: [
        { role: 'system', content: `${PREAMBLE}\n\n${skillIndexText(store, goal.domains)}` },
        { role: 'system', content: state },
      ],
      messages: [{ role: 'user', content: say }],
      tools: routingTools(picked),
      // The pick is the first load; stop as soon as one lands.
      stopWhen: [isStepCount(3), ({ steps }) => picked.length > 0 || !!steps.at(-1)?.toolCalls.some((c) => c.toolName === 'reply')],
      maxRetries: 1,
    });
    const got = picked[0] ?? '(no skill)';
    results.push({ say, expect: want, got });
    expect(want, `loaded ${got}`).toContain(got);
  });

  afterAll(() => {
    const ok = results.filter((r) => r.expect.includes(r.got)).length;
    const rows = results.map((r) => `${r.expect.includes(r.got) ? 'ok  ' : 'MISS'} ${r.got.padEnd(13)} want ${r.expect.join('|').padEnd(20)} ${r.say}`);
    console.log(`\nRouting: ${ok}/${results.length} right first loads\n${rows.join('\n')}\n`);
  });
});
