import { generateText, streamText, isStepCount, type LanguageModelUsage, type ModelMessage, type StopCondition, type SystemModelMessage, type ToolSet } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { googleWebSearchTool } from './websearch';
import { summarizeChange, dueNow, routedText, methodText, isStub, type FlowSession, type RoutedUpdate } from '@gambit/core';
import { db, type ChatRecord, type DisplayMsg } from './db';
import { loadApiKey } from './crypto';
import { getProvider, makeModel, GOOGLE_FALLBACK_MODEL, type ProviderKind } from './providers';
import { PREAMBLE, getSkillStore, skillIndexText, skillShapes, skillText, flowOf, skillFlows, type SkillStore } from './skills';
import { makeTools, goalStateJson, toolLabel, replySchema, type Reply } from './tools';
import { today } from './dates';
import { readRecord, restoreSnapshot, snapshot } from './goals';
import { changedKeys, changedLines } from './changes';
import { session } from './session';
import { pendingEditsText, type PageEdit } from './edits';
import { track } from './analytics';
import { ideasText, type IdeaLog } from './ideas';
import { coldReadTool } from './coldread';
import { t } from './i18n';

export type AgentEvent =
  | { type: 'text'; text: string }
  | { type: 'tool'; id: string; label: string; ok?: boolean }
  | { type: 'reply'; reply: Reply };

/** Context sent to the model per turn: about 60k characters of message
 * content, oldest whole turns dropped first. */
export const HISTORY_CHAR_BUDGET = 60_000;
/** Newest turns kept in storage per goal, after each completed turn. A turn
 * is one user message and everything that answers it, so the model's
 * history (which also holds every tool call and result) and the chat the
 * user sees always cover the same exchanges. */
export const CHAT_TURNS = 12;
const STUBBED = new Set(['load_skill', 'finish_skill', 'read_skill_file', 'get_goal']);
const CACHE = { anthropic: { cacheControl: { type: 'ephemeral' as const } } };
const uid = () => Math.random().toString(36).slice(2, 10);

/** One more call, forced to the reply tool, for a turn that ended without
 * a valid reply. Two tries, so a reply that runs long gets one rewrite. */
async function condenseToReply(model: Parameters<typeof streamText>[0]['model'], instructions: SystemModelMessage[], messages: ModelMessage[], reply: ToolSet[string], signal: AbortSignal, onUsage: (u: LanguageModelUsage) => void): Promise<Reply | undefined> {
  const ask: ModelMessage = { role: 'user', content: 'Condense what you just wrote into your reply call: one short point, one ask or next move, under 80 words in all.' };
  for (let i = 0; i < 2; i++) {
    const r = await generateText({ model, instructions, messages: [...messages, ask], tools: { reply: { ...reply, execute: undefined } }, toolChoice: { type: 'tool', toolName: 'reply' }, abortSignal: signal, maxRetries: 1 });
    onUsage(r.usage);
    const parsed = replySchema.safeParse(r.toolCalls[0]?.input);
    if (parsed.success) return parsed.data;
  }
  return undefined;
}

/** Stop once a reply call has gone through. Not the SDK's hasToolCall,
 * which also stops on a reply that failed validation, leaving the model no
 * step to fix it in. Typed like hasToolCall, so it fits any tool set. */
export const replied: StopCondition<any> = ({ steps }) =>
  steps.at(-1)?.toolResults.some((r) => r.toolName === 'reply') ?? false;

/**
 * Newest messages within a character budget, dropping the oldest whole
 * turns first. A turn starts at a 'user' message and runs through every
 * assistant/tool message that follows it, so the cut point only ever lands
 * on a 'user' message — never mid-turn, so tool-call/tool-result pairs stay
 * intact and no tool-result is left dangling at the start of the window.
 * The most recent turn (and within it, at minimum the latest user message)
 * is always kept even if it alone exceeds the budget.
 */
export function trimHistory(messages: ModelMessage[], budget = HISTORY_CHAR_BUDGET): { messages: ModelMessage[]; trimmed: boolean } {
  const turnStarts: number[] = [];
  messages.forEach((m, i) => { if (m.role === 'user') turnStarts.push(i); });
  if (turnStarts.length === 0) return { messages, trimmed: false };

  let total = 0;
  let start = messages.length;
  for (let t = turnStarts.length - 1; t >= 0; t--) {
    const turnStart = turnStarts[t];
    const turnEnd = t + 1 < turnStarts.length ? turnStarts[t + 1] : messages.length;
    let turnLen = 0;
    for (let i = turnStart; i < turnEnd; i++) turnLen += JSON.stringify(messages[i]).length;
    if (total + turnLen > budget && start < messages.length) break;
    total += turnLen;
    start = turnStart;
  }
  return { messages: messages.slice(start), trimmed: start > 0 };
}

/**
 * Keep the newest `turns` turns. A turn starts at a 'user' message and runs
 * through everything after it until the next one, so the cut only ever
 * lands on a user message: a tool call and its result are never split, and
 * no tool result is left dangling at the start. Counting turns rather than
 * messages is what keeps the model's history (several messages a turn) and
 * the display (two entries a turn) covering the same exchanges.
 */
export function keepLastTurns<T extends { role: string }>(messages: T[], turns = CHAT_TURNS): T[] {
  const starts: number[] = [];
  messages.forEach((m, i) => { if (m.role === 'user') starts.push(i); });
  if (starts.length <= turns) return messages;
  return messages.slice(starts[starts.length - turns]);
}

/**
 * The flow lines of the turn's state block: the active skill with what it
 * may write, the routed updates the user just confirmed, where the goal
 * sits in the method, and what the goal says is due, most pressing first.
 */
export function flowText(store: SkillStore, session: Pick<FlowSession, 'active' | 'caller'>, goal: Parameters<typeof dueNow>[0] & { domains?: string[] }, day: string, confirmed?: RoutedUpdate[]): string {
  const active = session.active ? flowOf(store, session.active) : undefined;
  const writes = (n?: string) => (n && flowOf(store, n)?.writes.join(', ')) || 'nothing';
  const lines = [
    active
      ? `Active skill: ${active.name}${active.checkpoint && session.caller ? `, inside ${session.caller} (writes ${writes(session.caller)})` : ` (writes ${writes(active.name)})`}.`
      : 'No skill is active; every write but remember and forget needs one.',
  ];
  const routed = routedText(confirmed);
  if (routed) lines.push(routed);
  lines.push(methodText(goal));
  const packs = (goal.domains ?? []).map((d) => `${d} (${store.index.filter((i) => i.flow.pack === d).map((i) => i.name).join(', ')})`);
  if (packs.length) lines.push(`Packs on this goal: ${packs.join('; ')}. Load one of these when its trigger fits, ahead of the core skill it deepens.`);
  const due = dueNow(goal, day, skillFlows(store));
  if (due.length) lines.push(`Due now: ${due.map((s) => `${s.skill} (${s.why})`).join('; ')}.`);
  const next = active?.checkpoint ? undefined : active?.next;
  if (next?.length) lines.push(`${active!.name} hands off to: ${next.join(', ')}.`);
  return lines.join('\n');
}

/** Loaded skill text lives in the system prompt while active, so old copies in history are dropped. */
export function compactToolResults(messages: ModelMessage[]): ModelMessage[] {
  return messages.map((m) => {
    if (m.role !== 'tool') return m;
    return {
      ...m,
      content: m.content.map((p) =>
        p.type === 'tool-result' && STUBBED.has(p.toolName)
          ? { ...p, output: { type: 'text' as const, value: '[omitted from history; the active skill is in the system prompt]' } }
          : p,
      ),
    };
  });
}

export async function runTurn(opts: {
  goalId: string;
  text: string;
  signal: AbortSignal;
  onEvent: (e: AgentEvent) => void;
  /** Lead with the fastest model (Gemini Flash-Lite): the first reply of
   * onboarding, where a quick answer matters more than a deep one. */
  quick?: boolean;
}): Promise<void> {
  const { goalId, text, signal, onEvent, quick } = opts;
  const prov = await getProvider();
  if (!prov) throw new Error(t('chat.error.noProvider'));
  const apiKey = await loadApiKey(prov.kind);
  if (!apiKey) throw new Error(t('chat.error.noKey'));
  const model = makeModel(prov, apiKey);

  const rec = await db.goals.get(goalId);
  if (!rec) throw new Error(t('chat.error.goalNotFound'));
  const read = await readRecord(rec);
  if (read.status !== 'ok') throw new Error(read.status === 'needs_app_update' ? t('chat.error.needsUpdate') : t('chat.error.unreadable', { error: read.error }));

  const chat: ChatRecord = (await db.chats.get(goalId)) ?? { goalId, model: [], display: [] };
  const snapshotId = await snapshot(goalId, 'turn');
  const before = read.data;

  chat.display.push({ id: uid(), role: 'user', text });
  await db.chats.put(chat);

  const store = await getSkillStore();
  // Stable within a goal: the index changes only when intake marks a pack.
  const stable = `${PREAMBLE}\n\n${skillIndexText(store, before.domains)}`;
  // Routed updates sitrep showed last turn are answered by this message, so
  // each routed skill is cleared to write in the turn it loads: this one only.
  const confirmed = chat.routed;
  const flow: FlowSession = { active: chat.activeSkill, caller: chat.callerSkill, fresh: [], cleared: confirmed?.map((r) => r.skill) };
  const brainstorm: { log?: IdeaLog } = { log: chat.brainstorm };
  const block = (title: string, name?: string) => {
    const s = name ? skillText(store, name) : null;
    return s ? `# ${title}: ${name}\n${s.text}` : '';
  };
  // A checkpoint writes with its caller's rights, so it takes the caller's shapes.
  const shaped = flow.active && flowOf(store, flow.active)?.checkpoint ? flow.caller : flow.active;
  const skillBlock = [block('Active skill', flow.active), block('Calling skill, resumed on finish_skill', flow.caller), shaped ? skillShapes(store, shaped) : ''].filter(Boolean).join('\n\n');
  const webSearch = (prov.kind === 'anthropic' || prov.kind === 'google') && !!prov.webSearch;
  const { messages: history, trimmed } = trimHistory(chat.model);
  const day = today();
  const sentEdits: PageEdit[] = chat.pendingEdits ?? [];
  const state = [
    `# Current goal state (id ${goalId}, today ${day})`,
    await goalStateJson(goalId),
    flowText(store, flow, before, day, confirmed),
    ideasText(brainstorm.log, flow.active === 'brainstorm'),
    pendingEditsText(sentEdits),
    webSearch ? 'Web search tool: available.' : 'Web search tool: not available; label unverified claims as such.',
    trimmed ? 'Earlier conversation was trimmed; the goal state above is the durable record.' : '',
  ].filter(Boolean).join('\n');

  // System text goes in as instructions: AI SDK 7 refuses system messages
  // inside messages. Each keeps its own Anthropic cache breakpoint.
  const system: SystemModelMessage[] = [
    { role: 'system', content: stable, providerOptions: CACHE },
    ...(skillBlock ? [{ role: 'system' as const, content: skillBlock, providerOptions: CACHE }] : []),
    { role: 'system', content: state },
  ];
  const userMsg: ModelMessage = { role: 'user', content: text };
  let skillLoads = 0;
  // Tokens spent outside the turn's own stream: elicit's fresh readers.
  const side = { input: 0, cached: 0, output: 0 };

  const tools = {
    ...makeTools({ goalId, session: flow, brainstorm, onSkillLoaded: () => { skillLoads++; } }),
    cold_read: coldReadTool(model, {
      active: () => flow.active,
      signal,
      onUsage: (u) => { side.input += u.inputTokens ?? 0; side.cached += u.inputTokenDetails?.cacheReadTokens ?? 0; side.output += u.outputTokens ?? 0; },
    }),
    ...(webSearch ? { web_search: prov.kind === 'google' ? googleWebSearchTool(model, signal) : anthropic.tools.webSearch_20250305({ maxUses: 3 }) } : {}),
  };

  let out = '';
  let reply: Reply | undefined;
  const entries: NonNullable<DisplayMsg['tools']> = [];
  const labels = new Map<string, string>();
  let error: string | undefined;
  let daily = false;
  let newMessages: ModelMessage[] = [];
  let usage = { input: 0, cached: 0, output: 0 };

  // A busy Gemini model (503) falls back to the other one quietly, as long
  // as nothing has streamed yet: the default then Flash-Lite, or the other
  // way round for a quick turn.
  const lite = () => makeModel({ ...prov, model: GOOGLE_FALLBACK_MODEL }, apiKey);
  const models = prov.kind !== 'google' || prov.model === GOOGLE_FALLBACK_MODEL
    ? [model]
    : quick ? [lite(), model] : [model, lite()];
  for (const [i, m] of models.entries()) {
    let raw: unknown;
    try {
      const result = streamText({
        model: m,
        instructions: system,
        messages: [...history, userMsg],
        tools: tools as ToolSet,
        // The reply call is the turn's last word: stop as soon as one lands.
        stopWhen: [isStepCount(12), replied],
        abortSignal: signal,
        maxRetries: 1,
      });
      for await (const part of result.stream) {
        if (part.type === 'start-step' && out) out += '\n\n';
        else if (part.type === 'text-delta') { out += part.text; onEvent({ type: 'text', text: out }); }
        else if (part.type === 'tool-call' && part.toolName === 'reply') {
          // An invalid reply goes back to the model as an error, and it retries.
          if (!part.invalid) { reply = part.input as Reply; onEvent({ type: 'reply', reply }); }
        } else if (part.type === 'tool-result' && part.toolName === 'reply') {
          continue;
        } else if (part.type === 'tool-call') {
          const label = toolLabel(part.toolName, part.input);
          labels.set(part.toolCallId, label);
          onEvent({ type: 'tool', id: part.toolCallId, label });
        } else if (part.type === 'tool-result') {
          const ok = (part.output as { ok?: boolean } | undefined)?.ok !== false;
          entries.push({ name: part.toolName, label: labels.get(part.toolCallId) ?? part.toolName, ok });
          onEvent({ type: 'tool', id: part.toolCallId, label: labels.get(part.toolCallId) ?? part.toolName, ok });
        } else if (part.type === 'error') {
          raw = part.error;
        }
      }
      if (!raw) {
        // Every step's messages; result.response holds only the last step's.
        newMessages = compactToolResults(await result.responseMessages);
        // usage totals every step of the turn.
        const u = await result.usage;
        usage = { input: u.inputTokens ?? 0, cached: u.inputTokenDetails?.cacheReadTokens ?? 0, output: u.outputTokens ?? 0 };
      }
    } catch (e) {
      raw = e;
    }
    if (!raw) { error = undefined; break; }
    error = signal.aborted ? t('chat.error.cancelled') : errorText(raw, prov.kind);
    daily = !signal.aborted && dailyLimit(raw);
    const busy = (raw as { statusCode?: number })?.statusCode === 503;
    if (!busy || signal.aborted || out || reply || entries.length || i === models.length - 1) break;
  }

  // A turn that ended without a valid reply (a model that skipped the call,
  // kept failing validation, or ran out of steps) never shows its raw text
  // as the answer: one forced reply call condenses it, and the text stays
  // under the reply as reasoning.
  if (!error && !reply && out.trim() && !signal.aborted) {
    reply = await condenseToReply(model, system, [...history, userMsg, ...newMessages], tools.reply, signal, (u) => {
      usage = { input: usage.input + (u.inputTokens ?? 0), cached: usage.cached + (u.inputTokenDetails?.cacheReadTokens ?? 0), output: usage.output + (u.outputTokens ?? 0) };
    }).catch(() => undefined);
    if (reply) onEvent({ type: 'reply', reply });
  }

  if (error) {
    newMessages = [{ role: 'assistant', content: `${out ? out + '\n\n' : ''}[Turn interrupted: ${error}]` }];
  }

  const afterRec = await db.goals.get(goalId);
  const after = afterRec ? await readRecord(afterRec) : null;
  const summary = after?.status === 'ok' ? summarizeChange(before, after.data) : [];

  const fresh = (await db.chats.get(goalId)) ?? chat;
  const displayId = uid();
  fresh.model = keepLastTurns([...chat.model, userMsg, ...newMessages]);
  fresh.activeSkill = flow.active;
  fresh.callerSkill = flow.caller;
  fresh.brainstorm = brainstorm.log;
  // A turn that failed leaves the routing for the retry to answer.
  if (!error) fresh.routed = flow.routed;
  // The edits this turn carried are told; any made while it ran wait for the next.
  if (!error) fresh.pendingEdits = (fresh.pendingEdits ?? []).filter((e) => !sentEdits.some((s) => JSON.stringify(s) === JSON.stringify(e)));
  const display: DisplayMsg[] = [
    ...fresh.display,
    { id: displayId, role: 'assistant', text: out, reply, tools: entries, summary, snapshotId: summary.length || error ? snapshotId : undefined, error, ...(error && daily ? { limit: 'daily' as const } : {}) },
  ];
  fresh.display = keepLastTurns(display);
  if (fresh.display.length < display.length) fresh.trimmed = true;
  await db.chats.put(fresh);

  // Usage counts: the skill and provider, which tools were refused, and
  // which sections the turn wrote. Names of things only, never their text.
  const skill = flow.active ?? 'none';
  track('turn', { provider: prov.kind, skill, ok: !error, cancelled: signal.aborted, quick: !!quick, edits: sentEdits.length });
  for (const e of entries) if (!e.ok) track('tool_refused', { tool: e.name, skill });
  if (after?.status === 'ok') {
    for (const key of changedKeys(before, after.data)) track('section_written', { key, skill });
    if (isStub(before) && !isStub(after.data)) track('goal_defined');
  }

  if (after?.status === 'ok') {
    const lines = changedLines(before, after.data);
    session.setTurn(goalId, displayId, lines, changedKeys(before, after.data));
    for (const line of lines) {
      const node = pathValue(after.data as unknown as Record<string, unknown>, line.path);
      if (node && typeof node === 'object' && (node as { status?: string }).status === 'dropped') {
        session.markDropped(goalId, line.path);
      }
    }
  }

  usage = { input: usage.input + side.input, cached: usage.cached + side.cached, output: usage.output + side.output };
  if (usage.input || usage.output || usage.cached) {
    await db.usage.add({
      ts: Date.now(), goalId, model: prov.model, ...usage, skillLoads,
      parts: { system: stable.length, skill: skillBlock.length, state: state.length, history: JSON.stringify(history).length },
    });
  }
}

function pathValue(root: Record<string, unknown>, path: string): unknown {
  return path.split('.').filter(Boolean).reduce<unknown>((node, key) => {
    if (node && typeof node === 'object') return (node as Record<string, unknown>)[key];
    return undefined;
  }, root);
}

/** OpenRouter's free models stop for the day after a set number of
 * requests: a 429 naming the daily cap ("free-models-per-day"), unlike the
 * per-minute one, which a retry soon clears. */
export function dailyLimit(e: unknown): boolean {
  const err = ((e as { lastError?: unknown })?.lastError ?? e) as { statusCode?: number; message?: string; responseBody?: string };
  return err?.statusCode === 429 && /per-day|per day|daily/i.test(`${err.message ?? ''} ${err.responseBody ?? ''}`);
}

export function errorText(e: unknown, kind?: ProviderKind): string {
  // A retried call wraps the provider's own error ("Failed after 2 attempts").
  const inner = (e as { lastError?: unknown })?.lastError;
  if (inner) e = inner;
  const err = e as { message?: string; statusCode?: number; responseBody?: string };
  if (typeof navigator !== 'undefined' && !navigator.onLine)
    return t('chat.error.offline');
  const google = kind === 'google';
  if (err?.statusCode === 401 || err?.statusCode === 403 || (google && err?.statusCode === 400 && /api key/i.test(err.message ?? '')))
    return t('chat.error.checkKey');
  if (dailyLimit(err))
    return t('chat.error.dailyLimit');
  if (err?.statusCode === 429)
    return google
      ? t('chat.error.googleLimit')
      : t('chat.error.tooMany');
  if (err?.statusCode === 503 || err?.statusCode === 529)
    return google
      ? t('chat.error.googleBusy')
      : t('chat.error.providerBusy');
  return err?.message ?? String(e);
}

/** Restore the goal to before this turn. Applied writes in a failed turn are kept unless the user calls this. */
export async function undoTurn(goalId: string, displayId: string) {
  const chat = await db.chats.get(goalId);
  const msg = chat?.display.find((m) => m.id === displayId);
  if (!chat || !msg?.snapshotId) return;
  await restoreSnapshot(msg.snapshotId);
  msg.undone = true;
  chat.routed = undefined;
  session.clearLoop();
  session.clearFresh();
  chat.model.push(
    { role: 'user', content: '(System note: the user undid your previous turn; its goal changes were rolled back. The goal state in the system prompt is authoritative.)' },
    { role: 'assistant', content: 'Understood.' },
  );
  await db.chats.put(chat);
}

export async function clearChat(goalId: string) {
  await db.chats.delete(goalId);
}
