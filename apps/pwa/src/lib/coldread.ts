import { generateText, tool, type LanguageModel, type LanguageModelUsage } from 'ai';
import { z } from 'zod';
import { DIRECTIONS, findMethod, type Method } from './skills';

// Independent readers for elicit's full review. A model asked to criticise
// its own draft has just read its own reasons for it. So each reader is a
// separate call on the same key and model that sees only the draft, what it
// is for and what is settled: never the chat, the goal or another reader.

export const READERS_MAX = 3;

export interface ColdBrief { target: string; purpose: string; settled?: string[] }
type Generate = typeof generateText;

export function coldPrompt(brief: ColdBrief, m: Method): string {
  return [
    'You are reading a piece of work you did not write. You owe its author nothing but the truth.',
    `# The work\n${brief.target}`,
    `# What it is for\n${brief.purpose}`,
    brief.settled?.length ? `# Settled: work within these, never argue them again\n${brief.settled.map((s) => `- ${s}`).join('\n')}` : '',
    `# Your method: ${m.name} (${DIRECTIONS[m.direction].toLowerCase()})\n${m.description}\nShape of what you produce: ${m.form}`,
    `# Return
First the method's output, in under 150 words. Then "Findings": at most five, worst first, each saying where in the work, what is wrong or missing, and the change you propose. Report only what is particular to this work; drop anything true of every piece of its kind. If it holds up, say so, name the strongest objection it survived, and return no findings. Mark anything you assume as an assumption, never as a fact. Write in the language of the work.`,
  ].filter(Boolean).join('\n\n');
}

/** Run one reader per method, side by side. A reader that fails is reported
 * beside the ones that didn't. `generate` is injectable so tests need no network. */
export async function coldRead(model: LanguageModel, brief: ColdBrief, names: string[], opts: { signal?: AbortSignal; generate?: Generate; onUsage?: (u: LanguageModelUsage) => void } = {}) {
  const generate = opts.generate ?? generateText;
  const notFound = names.filter((n) => !findMethod(n));
  if (notFound.length) return { ok: false as const, error: `no method named ${notFound.join(', ')}; list them with elicitation_methods` };
  const chosen = [...new Set(names.map((n) => findMethod(n)!))];
  const readers = await Promise.all(chosen.map(async (m) => {
    try {
      const r = await generate({ model, prompt: coldPrompt(brief, m), abortSignal: opts.signal, maxRetries: 1 });
      opts.onUsage?.(r.usage);
      return { method: m.name, text: r.text };
    } catch (e) {
      return { method: m.name, error: e instanceof Error ? e.message : 'the reader failed' };
    }
  }));
  return readers.some((r) => 'text' in r)
    ? { ok: true as const, readers }
    : { ok: false as const, error: 'no reader answered; run the methods yourself and say the read was not independent', readers };
}

/** The `cold_read` tool, for elicit only and once a turn: each reader is a
 * call on the user's own key. */
export function coldReadTool(model: LanguageModel, opts: { active: () => string | undefined; signal?: AbortSignal; onUsage?: (u: LanguageModelUsage) => void }) {
  let used = false;
  return tool({
    description: `Only while elicit is active, once a turn: have up to ${READERS_MAX} fresh readers review a draft, one per method. Each sees only what you pass here, not this chat, so put the draft in word for word and never your defence of it.`,
    inputSchema: z.object({
      target: z.string().min(1).max(6000).describe('The work to review, word for word.'),
      purpose: z.string().min(1).max(600).describe('What it is for, who it has to work on, and the facts a reader needs.'),
      settled: z.array(z.string().max(200)).max(12).optional().describe('Decisions, limits and rejected moves the reader must not reopen.'),
      methods: z.array(z.string()).min(1).max(READERS_MAX).describe('Method names, each from a different direction.'),
    }),
    execute: async ({ methods, ...brief }) => {
      if (opts.active() !== 'elicit') return { ok: false as const, error: 'cold_read runs only while elicit is active' };
      if (used) return { ok: false as const, error: 'the readers have already run this turn; work with what they returned' };
      const r = await coldRead(model, brief, methods, opts);
      if (r.ok) used = true;
      return r;
    },
  });
}
