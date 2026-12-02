// The Zod schema for a goal document — the single source of truth every
// reader (goal store, dashboard, write tools, import) validates through.
// Mirrors AGENTS.md's "each key has exactly one owning skill" rule: each
// top-level key here is owned by exactly one skill and is replaced
// wholesale on write, never appended to. `log` is the one append-only
// array; `memory` is edited entry by entry through remember/forget (ops.mjs).
//
// Date fields are strict `YYYY-MM-DD` plus a real-calendar-date refine —
// no free text.

import { z } from 'zod';
import { BRANCH_MAX_WORDS_BY_LANG, GOAL_MAX_WORDS_BY_LANG, WORDING, branchMaxWords } from './lang.mjs';

export const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'must be YYYY-MM-DD')
  .refine((s) => {
    const [y, m, d] = s.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }, 'not a real calendar date');

/** Most tasks one line of the plan holds, waiting ones included. */
export const NEXT_ACTIONS_MAX = 10;

const shortLabel = z.string().min(1).max(40);
const mediumLabel = z.string().min(1).max(120);

const kind = z.enum(['control', 'influence']);
const assessment = z.enum(['on_track', 'at_risk', 'stalled', 'regressing']);

const detail = z.string().max(280).optional();

const successCriterion = z.object({
  text: z.string().min(1).max(120),
  kind,
  lineOfOperation: shortLabel.optional(),
  detail,
});

const person = z.object({
  name: shortLabel,
  status: z.enum(['confirmed', 'tentative', 'lead']),
  doing: mediumLabel,
  detail,
});

const postureLevel = z.object({
  level: z.number().int().min(1),
  label: shortLabel,
  meaning: mediumLabel.optional(),
});

const posture = z.object({
  current: z.object({
    level: z.number().int().min(1),
    label: shortLabel,
  }),
  levels: z.array(postureLevel).min(1),
  triggers: z.array(mediumLabel).max(10),
  lastReviewed: dateString,
});

// A plan line's moves are tasks that can point at each other, so the order,
// the escalations and the forks are links the page draws rather than words
// the model has to write.
//
// 'proposed' is a move the advisor suggested that the user hasn't agreed to
// yet — shown as a sticky note to keep (→ 'pending') or toss (→ 'dropped').
// Only next actions can be proposed.
// `when` is the date the move is due by, optional: a move the user adds on
// the page carries no date until they or the advisor give it one. `doneOn`
// is the date it was ticked done, stamped by setStatus and writeSection
// (ops.mjs) and present only while the status is 'done'.
//
// `id` names a task so others can point at it. `after` lists the tasks it
// waits on. `if` makes it conditional: `noReply` is an escalation, taken
// when the task it names went out (done) and got no reply in `days`;
// `event` is a fork, taken once the event happens (`happened`). A task
// with `to` is a message to someone in `people` or `stakeholders`;
// `level` places an escalation on the ladder (interests → rights →
// power: ask, formal channels, go public). `replied` is the date they
// answered, `reply` what they said.
export const TASK_ID = /^[a-z0-9][a-z0-9-]{0,23}$/;
// A repeating task (a habit, a training session, a weekly review) is one
// task with `every`: it comes round every n days from `when`, its first
// day, until `until` if set. Ticking it records the day in `doneDates`
// (newest kept) and leaves it pending; it reads done until its next
// occurrence comes round (occurrenceOf). Only the current occurrence
// counts, so a missed day is just missed, never a pile of overdue copies.
export const EVERY_MAX = 31;
export const DONE_DATES_MAX = 30;
export const ESCALATION_LEVELS = ['interests', 'rights', 'power'];

const taskId = z.string().regex(TASK_ID, 'a short id: lower-case letters, digits and dashes, up to 24');

// A fork's `response` says which of the opponent's moves it answers, on a
// line built as a dilemma (one with `hits`): concede, crack down (repress),
// offer a seat or a forum (coopt), discredit (smear), or change the field
// (a manufactured crisis that pushes everything else off the agenda). It
// lets the due list see a dilemma with no answer ready for the moves an
// opponent reaches for first. Ignoring needs no fork: the line runs on.
export const RESPONSES = ['concede', 'repress', 'coopt', 'smear', 'field'];

const trigger = z.union([
  z.object({ noReply: taskId, days: z.number().int().min(1).max(90) }).strict(),
  z.object({ event: mediumLabel, by: dateString.optional(), happened: z.literal(true).optional(), response: z.enum(RESPONSES).optional() }).strict(),
]);

const nextAction = z.object({
  id: taskId.optional(),
  action: mediumLabel,
  who: shortLabel,
  when: dateString.optional(),
  status: z.enum(['proposed', 'pending', 'done', 'dropped']).default('pending'),
  doneOn: dateString.optional(),
  detail,
  after: z.array(taskId).max(3).optional(),
  if: trigger.optional(),
  to: shortLabel.optional(),
  level: z.enum(ESCALATION_LEVELS).optional(),
  replied: dateString.optional(),
  reply: mediumLabel.optional(),
  every: z.number().int().min(1).max(EVERY_MAX).optional(),
  until: dateString.optional(),
  doneDates: z.array(dateString).max(DONE_DATES_MAX).optional(),
});

// items: an optional flat sub-list (e.g. "8 subs, one line each") a
// finding needs to enumerate rather than pack into one run-on `detail`
// sentence. Each entry carries its own status. Capped at 10: a list that
// grows past this belongs in its own finding.
const subItem = z.object({
  label: shortLabel,
  status: z.enum(['pending', 'done', 'dropped']).default('pending'),
});

const items = z.array(subItem).max(10).optional();

// A critical-path step is a milestone: a point the line passes, not a
// thing to do. It has no status of its own: it is reached once every task
// it lists in `after` is done or dropped, with at least one done
// (milestoneReached). It shares the plan's ids with the tasks, so a task
// can also wait on a milestone. The write path (writeRules.plan) requires
// its id and at least one task in after; the read path doesn't, so a
// record written before that still reads.
const milestone = z.object({
  id: taskId.optional(),
  label: shortLabel,
  detail,
  after: z.array(taskId).max(NEXT_ACTIONS_MAX).optional(),
});

// Meadows' places to intervene in a system, weakest first: change a number
// (a tax rate, a budget line), a feedback loop, who knows what, the rules,
// the system's goal, or the paradigm it runs on.
export const LEVERAGE = ['parameter', 'feedback', 'information', 'rules', 'goals', 'paradigm'];

// focus: true marks the one line holding the Schwerpunkt. The index card
// takes its first pending next action before any other line's. The focus
// line carries at least one conditional task (ops.mjs): what happens if
// it stalls.
//
// `hits` makes a line a dilemma: it names the opposing system's critical
// requirement it works on, verbatim from systemsNotes.cog.requirements
// (ops.mjs refuses one that isn't there). `leverage` ranks where it
// intervenes (LEVERAGE).
const lineOfOperation = z.object({
  label: shortLabel,
  focus: z.literal(true).optional(),
  hits: shortLabel.optional(),
  leverage: z.enum(LEVERAGE).optional(),
  criticalPath: z.array(milestone).max(6),
  nextActions: z.array(nextAction).max(NEXT_ACTIONS_MAX),
  status: z.enum(['on_schedule', 'at_risk', 'blocked', 'done']).optional(),
  blocker: mediumLabel.optional(),
});

/** The line the plan concentrates on: the focus line, else the first. */
export const focusLineOf = (plan) => plan?.linesOfOperation.find((l) => l.focus) ?? plan?.linesOfOperation[0];

/** Whether a line says what happens if it stalls: a conditional task. */
export const hasBranch = (line) => Boolean(line?.nextActions.some((a) => a.if));

/** Every milestone (critical-path step) in the plan, with its path. */
export const milestonesOf = (plan) => (plan?.linesOfOperation ?? []).flatMap((l, li) =>
  l.criticalPath.map((step, si) => ({ step, line: l, li, si, path: `plan.linesOfOperation.${li}.criticalPath.${si}` })));

/** Every task in the plan, with its path. */
export const tasksOf = (plan) => (plan?.linesOfOperation ?? []).flatMap((l, li) =>
  l.nextActions.map((a, ai) => ({ task: a, line: l, li, ai, path: `plan.linesOfOperation.${li}.nextActions.${ai}` })));

/**
 * Whether a milestone is reached: every task it lists in `after` is done
 * or dropped, and at least one is done. One whose tasks were all dropped
 * has lost its route, so it isn't reached. Derived, never stored: unticking
 * a task un-reaches the milestones it leads to.
 */
export function milestoneReached(step, plan) {
  const tasks = new Map(tasksOf(plan).filter((t) => t.task.id).map((t) => [t.task.id, t.task]));
  const toward = (step?.after ?? []).map((id) => tasks.get(id)).filter(Boolean);
  return toward.some((t) => t.status === 'done') && toward.every((t) => t.status === 'done' || t.status === 'dropped');
}

const DAY_MS = 86_400_000;
const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
export const addDays = (date, n) => new Date(Date.parse(`${date}T12:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

/**
 * Where a repeating task stands today: the occurrence it's on (`start`,
 * the day it came due, or `when` while that's still ahead), the first day
 * a tick counts toward it (`from`), whether it's ticked (`done`), the
 * day it's next due (`due`: start, or the one after once ticked), and
 * whether it has run past `until` (`over`). Null for a one-off task.
 */
export function occurrenceOf(task, today) {
  if (!task?.every || !task.when) return null;
  const ahead = today < task.when;
  const k = ahead ? 0 : Math.floor(daysBetween(task.when, today) / task.every);
  const start = addDays(task.when, k * task.every);
  // A tick counts toward the occurrence from its start; before the first
  // day, a tick within one interval of it counts toward that first one.
  const from = ahead ? addDays(task.when, 1 - task.every) : start;
  const done = (task.doneDates ?? []).some((d) => d >= from);
  const due = done ? addDays(start, task.every) : start;
  return { start, from, done, due, over: !!task.until && due > task.until };
}

/** The day a task is due: a one-off's `when`, a repeating task's next occurrence. */
export function dueOn(task, today) {
  return occurrenceOf(task, today)?.due ?? task?.when;
}

/** How many occurrences in a row were kept, counting back from the latest
 * tick; 0 once an occurrence went by unticked. */
export function streakOf(task, today) {
  const dates = [...new Set(task?.doneDates ?? [])].sort();
  if (!task?.every || !dates.length) return 0;
  const occ = occurrenceOf(task, today);
  // The open occurrence may still be ticked today; the one before it can't be.
  if (!occ.done && daysBetween(dates.at(-1), occ.start) > task.every) return 0;
  let n = 1;
  for (let i = dates.length - 1; i > 0 && daysBetween(dates[i - 1], dates[i]) <= task.every; i--) n++;
  return n;
}

/**
 * Where a task stands today. done, dropped and proposed are its status;
 * otherwise 'blocked' while a task it waits on isn't done (a dropped one no
 * longer holds it), 'waiting' while its condition hasn't come true, and
 * 'live' when it is a move to make now. An escalation's condition comes
 * true once the task it follows went out, got no reply, and `days` passed.
 * A repeating task reads 'done' while its current occurrence is ticked.
 * @returns {'done'|'dropped'|'proposed'|'blocked'|'waiting'|'live'}
 */
export function taskState(task, plan, today) {
  if (task.status !== 'pending') return task.status;
  // A repeating task ticked for this occurrence, or past its until, reads
  // done until it comes round again: it isn't a move to make now.
  const occ = occurrenceOf(task, today);
  if (occ && (occ.done || occ.over)) return 'done';
  const byId = new Map(tasksOf(plan).map((t) => t.task).filter((x) => x.id).map((x) => [x.id, x]));
  const steps = new Map(milestonesOf(plan).map((m) => m.step).filter((x) => x.id).map((x) => [x.id, x]));
  const holds = (id) => (steps.has(id) ? !milestoneReached(steps.get(id), plan) : ['pending', 'proposed'].includes(byId.get(id)?.status));
  if ((task.after ?? []).some(holds)) return 'blocked';
  const cond = task.if;
  if (cond && 'noReply' in cond) {
    const sent = byId.get(cond.noReply);
    if (sent?.status !== 'done' || sent.replied || !sent.doneOn) return 'waiting';
    return daysBetween(sent.doneOn, today) >= cond.days ? 'live' : 'waiting';
  }
  if (cond && 'event' in cond && !cond.happened) return 'waiting';
  return 'live';
}

const plan = z.object({
  linesOfOperation: z.array(lineOfOperation).min(1),
});

const labeledFinding = z.object({
  label: mediumLabel,
  detail,
  items,
});

// The opposing system's centre of gravity (Strange): what its strength
// rests on, and the requirements it can't do without. `of` is whose system
// it is; `heldBy` the people or stakeholders name that supplies a
// requirement (ops.mjs checks it); `vulnerable` marks the ones that can
// give. A plan line that `hits` one names it verbatim.
export const REQUIREMENTS_MAX = 6;

const requirement = z.object({
  label: shortLabel,
  heldBy: shortLabel.optional(),
  vulnerable: z.boolean(),
  detail,
});

const cog = z.object({
  of: shortLabel,
  label: mediumLabel,
  requirements: z.array(requirement).min(1).max(REQUIREMENTS_MAX),
});

const systemsNotes = z.object({
  schwerpunkt: mediumLabel,
  rationale: mediumLabel.optional(),
  confidence: z.enum(['high', 'moderate', 'low']),
  topFindings: z.array(labeledFinding).max(5),
  cog: cog.optional(),
  lastReviewed: dateString,
});

// dependsOn: the name of the one person this risk hangs on, matching a
// `people[].name` or `stakeholders[].name` — drawn as an arrow between them.
const riskNote = z.object({
  item: mediumLabel,
  detail: mediumLabel.optional(),
  source: z.enum(['threat', 'premortem', 'backfire', 'wargame']),
  accepted: z.boolean(),
  dependsOn: shortLabel.optional(),
});

// A criterion can be 'met' outright, which a log assessment can't: the
// goal as a whole is never "met" mid-run, one of its criteria can be.
const criterionStatus = z.object({
  text: z.string().min(1).max(120),
  kind,
  lineOfOperation: shortLabel.optional(),
  status: z.enum(['met', 'on_track', 'at_risk', 'stalled', 'regressing']),
  detail,
});

// Where a party sits behind the decision (power analysis): out `front`
// (the visible decider), a `handler` (who decides what they decide), or a
// `puppeteer` (whose needs the arrangement serves). `reliesOn` names the
// parties it depends on, people or stakeholders names, verbatim (ops.mjs
// checks them). `evidence` grades the link that placed it: `documented`
// (records, filings, court papers) or `reported` (credible journalism).
// A link only inferred isn't a stakeholder yet: it's an intel question.
export const LAYERS = ['front', 'handler', 'puppeteer'];
export const EVIDENCE = ['documented', 'reported'];

const stakeholder = z.object({
  name: shortLabel,
  power: z.enum(['high', 'med', 'low']),
  stanceCurrent: shortLabel,
  stanceTarget: shortLabel,
  via: mediumLabel,
  detail,
  layer: z.enum(LAYERS).optional(),
  reliesOn: z.array(shortLabel).max(3).optional(),
  evidence: z.enum(EVIDENCE).optional(),
});

const exposureItem = z.object({
  item: mediumLabel,
  status: z.enum(['open', 'accepted']),
  mustHandleBefore: shortLabel.optional(),
  acceptedDate: dateString.optional(),
  why: mediumLabel.optional(),
});

const capacity = z.object({
  availableHrsPerWeek: z.number().min(0).nullable(),
  runway: shortLabel,
  watch: mediumLabel.optional(),
  detail,
  lastReviewed: dateString,
});

const forecast = z.object({
  statement: mediumLabel,
  probability: z.number().int().min(0).max(100),
  resolvesBy: dateString,
  resolvesVia: shortLabel,
  resolved: z.boolean(),
  outcome: z.enum(['yes', 'no']).optional(),
  verdict: mediumLabel.optional(),
  detail,
});

const experiment = z.object({
  assumption: mediumLabel,
  test: mediumLabel,
  passIf: mediumLabel,
  by: dateString,
  done: z.boolean(),
  result: mediumLabel.optional(),
  changedAsResult: mediumLabel.optional(),
  detail,
});

// An 'open' decision is a choice named but not yet made: it carries the
// question (and optionally when it must be settled by), and gets its
// choice and reverse-if condition once it's decided.
const decision = z
  .object({
    date: dateString,
    status: z.enum(['open', 'decided']).default('decided'),
    question: mediumLabel.optional(),
    choice: mediumLabel.optional(),
    because: mediumLabel.optional(),
    reverseIf: mediumLabel.optional(),
    reviewBy: dateString.optional(),
  })
  .superRefine((d, ctx) => {
    if (d.status === 'open' && !d.question) ctx.addIssue({ code: 'custom', path: ['question'], message: 'an open decision needs its question' });
    if (d.status === 'decided') {
      if (!d.choice) ctx.addIssue({ code: 'custom', path: ['choice'], message: 'a decided decision needs its choice' });
      if (!d.reverseIf) ctx.addIssue({ code: 'custom', path: ['reverseIf'], message: 'a decided decision needs its reverse-if condition' });
    }
  });

// An open question whose answer would change the plan: what to find out,
// why it matters, by when, and how. `via` is the way to find out (ask
// someone, read a filing, visit), so the question is a task, not a worry.
export const INTEL_MAX = 8;

const intelItem = z.object({
  question: mediumLabel,
  why: mediumLabel.optional(),
  by: dateString.optional(),
  via: shortLabel,
  status: z.enum(['open', 'answered']),
  answer: mediumLabel.optional(),
});

// A distinct course of action, compared side by side before one is chosen:
// why it could win, what could sink it, and how others would react to it
// with our answer. At most one carries `chosen`.
export const COURSES_MAX = 3;

const course = z.object({
  name: shortLabel,
  idea: mediumLabel,
  wins: mediumLabel.optional(),
  risks: mediumLabel.optional(),
  counter: mediumLabel.optional(),
  chosen: z.literal(true).optional(),
});

const courses = z.array(course).max(COURSES_MAX).superRefine((cs, ctx) => {
  if (cs.filter((c) => c.chosen).length > 1) ctx.addIssue({ code: 'custom', message: 'only one course can carry chosen: true' });
});

// Prep for one two-way conversation: who it is with (a `people` or
// `stakeholders` name, verbatim), when, what we ask for, our best
// alternative if it fails, the line we walk away at, and what we can give.
// `done` and `outcome` record how it went.
export const PREP_MAX = 5;

const prepItem = z.object({
  with: shortLabel,
  on: dateString.optional(),
  ask: mediumLabel,
  batna: mediumLabel,
  walkAway: mediumLabel,
  concessions: z.array(shortLabel).max(5),
  done: z.boolean(),
  outcome: mediumLabel.optional(),
});

// A log entry records what happened in one exchange, not the state of the
// goal: the owning keys already hold that. Hence few notes per entry.
export const LOG_NOTES_MAX = 3;

// focusLine: the verbatim text of the one line on the page the focus lands
// on (a success criterion, next action or critical-path step), so the page
// can highlight it. The latest entry with a focus is the current focus.
const logEntry = z.object({
  date: dateString,
  assessment: assessment.optional(),
  focus: z.string().max(160).nullable(),
  focusLine: z.string().min(1).max(120).optional(),
  notes: z.array(mediumLabel).max(LOG_NOTES_MAX),
  source: shortLabel.optional(),
});

// What the user has told the advisor that no owned key holds: a fact, a
// preference, a constraint, or a move they turned down. Small enough to
// sit in full in every turn's context, so nothing needs retrieving.
export const MEMORY_CAP = 20;
export const MEMORY_KINDS = ['fact', 'preference', 'constraint', 'rejected'];

const memoryEntry = z.object({
  kind: z.enum(MEMORY_KINDS),
  text: mediumLabel,
  date: dateString,
});

// A sub-goal is a part or condition of the aim itself (e.g. the clause after
// a dash in "open a third salon — without burning out"), not a measurable
// success criterion. Short list, short entries — this is a title-adjacent
// fragment listed under the goal title, not a place to restate
// criteria. Word/char caps mirror the goal sentence's own 10-word rule,
// loosened slightly (12 words) since these are read on their own line
// rather than as a page title.
const subGoal = z
  .string()
  .min(1)
  .max(100)
  .refine((s) => s.trim().split(/\s+/).filter(Boolean).length <= 12, 'must be 12 words or fewer');

// The domain packs a goal draws on (domain-skills/<pack>/): set by intake,
// checked by canLoad (flow.mjs) before a pack's skill loads. A goal can be
// more than one kind ("a business that funds my activism"), so it is a list.
// Core holds no list of packs: a pack is a folder the app bundles, so core
// checks only that a name is well formed, and the app refuses a domains
// write naming a pack it doesn't have.
export const PACK_NAME = /^[a-z][a-z0-9-]{1,23}$/;
export const DOMAINS_MAX = 8;

const domains = z.array(z.string().regex(PACK_NAME, 'a pack name: lower-case letters, digits and dashes'))
  .max(DOMAINS_MAX).refine((ds) => new Set(ds).size === ds.length, 'each domain once');

export const goalSchema = z.object({
  schemaVersion: z.literal(5),
  goal: z.string().min(1).max(200),
  subGoals: z.array(subGoal).max(5).optional(),
  successCriteria: z.array(successCriterion).min(1),
  deadline: dateString.nullable(),
  people: z.array(person),
  domains: domains.default([]),
  posture: posture.nullable(),
  plan: plan.nullable(),
  systemsNotes: systemsNotes.nullable(),
  riskNotes: z.array(riskNote),
  criteriaStatus: z.array(criterionStatus),
  stakeholders: z.array(stakeholder),
  exposure: z.array(exposureItem),
  capacity: capacity.nullable(),
  forecasts: z.array(forecast),
  experiments: z.array(experiment),
  decisions: z.array(decision),
  intel: z.array(intelItem).max(INTEL_MAX).default([]),
  courses: courses.default([]),
  prep: z.array(prepItem).max(PREP_MAX).default([]),
  // When each key last changed, as an ISO timestamp. Stamped by writeSection
  // (ops.mjs), never written by a skill; suggestSkills (flow.mjs) compares
  // it against what each section is built from.
  updated: z.record(z.string(), z.string()).optional(),
  memory: z.array(memoryEntry).max(MEMORY_CAP),
  log: z.array(logEntry),
});

// The goal sentence's word cap for new writes only (existing records may
// already exceed it and must still read — this is enforced on the write
// path in ops.mjs's writeSection, not here, so old documents never fail
// schema validation on read). Exported so the write path and its tests
// share one number.
// English's cap; the other languages get a little more room (goalMaxWords, lang.mjs).
export const GOAL_MAX_WORDS = GOAL_MAX_WORDS_BY_LANG.en;

// Write-only rules: Zod conditions checked by writeSection (ops.mjs) on top
// of goalSchema, but never on the read path — a goal saved before a rule
// existed must still load, and picks the rule up on its owner's next write.
//
// A proposed move needs its `detail`: the sticky note asks the user to keep
// or toss it, and the why is what makes that an informed choice. At most one
// line carries `focus` — the Schwerpunkt is one thing, not a ranking. Task
// links point at real tasks and never loop. An escalation goes to someone
// else and climbs the ladder, never down it. A fork's event is read at a
// glance under the task it hangs on: one short phrase, a fact that
// happened. Reading grade (readability.mjs) can't catch a run-on or
// headline-speak line of short words, so these are rules of their own.
// Each holds every language's wording together (WORDING, lang.mjs).
export const BRANCH_MAX_WORDS = BRANCH_MAX_WORDS_BY_LANG.en;

// Headline-speak for an absence ("reply names no chase"): short, but hard
// to read cold. "Hasn't …" says the same thing as something that happened.
const ABSENCE = /\b(names|shows|lists|mentions|gives|sets|includes|has)\s+no\b/i;

const eventText = (text, ctx, path) => {
  const max = branchMaxWords(text);
  if (wordCount(text) > max) {
    ctx.addIssue({ code: 'custom', path, message: `${wordCount(text)} words; keep it to ${max} or fewer: one short phrase, no second clause` });
  }
  const lead = text.trim().match(WORDING.ifLead);
  if (lead) ctx.addIssue({ code: 'custom', path, message: `drop the leading "${lead[0]}"; the page adds it` });
  const absent = text.match(ABSENCE);
  if (absent) {
    ctx.addIssue({ code: 'custom', path, message: `"${absent[0]}" names something missing; say what happened instead ("hasn't set a date", not "sets no date")` });
  }
  if (/[;:]|\.\s/.test(text)) ctx.addIssue({ code: 'custom', path, message: 'one phrase only: no colon, semicolon or second sentence' });
};

/** Whether a name means the user: an escalation goes to someone else. */
export const isSelfName = (name) => WORDING.self.test(String(name ?? '').trim());

// A conditional task is a fork: a move the user wouldn't make otherwise.
// These words say the plan carries on unchanged, so it forks nothing.
const NO_FORK = WORDING.noFork;

const keyOf = (name) => String(name ?? '').trim().toLowerCase();

export const writeRules = {
  // A party placed behind the decision says how the link is known; one only
  // inferred is an intel question until it's found out.
  stakeholders: z.array(stakeholder).superRefine((list, ctx) => {
    list.forEach((s, i) => {
      if (s.layer && !s.evidence) {
        ctx.addIssue({ code: 'custom', path: [i, 'evidence'], message: `"${s.name}" is placed as ${s.layer}: say how that's known (documented or reported). A link only inferred goes in intel as a question to find out, not here` });
      }
      (s.reliesOn ?? []).forEach((n, k) => {
        if (keyOf(n) === keyOf(s.name)) ctx.addIssue({ code: 'custom', path: [i, 'reliesOn', k], message: `"${s.name}" can't rely on itself` });
      });
    });
  }),
  systemsNotes: systemsNotes.superRefine((n, ctx) => {
    const seen = new Set();
    (n.cog?.requirements ?? []).forEach((r, i) => {
      if (seen.has(keyOf(r.label))) ctx.addIssue({ code: 'custom', path: ['cog', 'requirements', i, 'label'], message: `"${r.label}" is listed twice; each requirement once, so a plan line can name it` });
      seen.add(keyOf(r.label));
    });
  }),
  plan: plan.superRefine((p, ctx) => {
    if (p.linesOfOperation.filter((l) => l.focus).length > 1) {
      ctx.addIssue({ code: 'custom', path: ['linesOfOperation'], message: 'only one line can carry focus: true' });
    }
    const tasks = tasksOf(p);
    const milestones = milestonesOf(p);
    const at = (t, ...rest) => ['linesOfOperation', t.li, 'nextActions', t.ai, ...rest];
    const atStep = (m, ...rest) => ['linesOfOperation', m.li, 'criticalPath', m.si, ...rest];
    // Tasks and milestones share one set of ids. byId holds { task } for a
    // task and { step } for a milestone.
    const byId = new Map();
    for (const t of tasks) {
      const id = t.task.id;
      if (!id) continue;
      if (byId.has(id)) ctx.addIssue({ code: 'custom', path: at(t, 'id'), message: `id "${id}" is already used; each task's id is its own` });
      else byId.set(id, t);
    }
    for (const m of milestones) {
      const id = m.step.id;
      if (!id) continue;
      if (byId.has(id)) ctx.addIssue({ code: 'custom', path: atStep(m, 'id'), message: `id "${id}" is already used; each milestone's id is its own` });
      else byId.set(id, m);
    }
    for (const m of milestones) {
      if (!m.step.id) {
        ctx.addIssue({ code: 'custom', path: atStep(m, 'id'), message: `"${m.step.label}" needs an id, so the plan keeps track of it` });
      }
      if (!m.step.after?.length) {
        ctx.addIssue({ code: 'custom', path: atStep(m, 'after'), message: `"${m.step.label}" lists no tasks; a milestone comes after the tasks that reach it, so give those tasks ids and list them in after` });
      }
      (m.step.after ?? []).forEach((id, k) => {
        const reach = byId.get(id)?.task;
        if (!reach) ctx.addIssue({ code: 'custom', path: atStep(m, 'after', k), message: `no task has id "${id}"; a milestone comes after the tasks that reach it` });
        else if (reach.every && !reach.until) ctx.addIssue({ code: 'custom', path: atStep(m, 'after', k), message: `"${reach.action}" repeats with no end, so it never reaches a milestone; give it until, or reach it with a one-off task` });
      });
    }
    const links = (a) => [...(a.after ?? []), ...(a?.if && 'noReply' in a.if ? [a.if.noReply] : [])];
    for (const t of tasks) {
      const a = t.task;
      if (a.status === 'proposed' && !a.detail?.trim()) {
        ctx.addIssue({ code: 'custom', path: at(t, 'detail'), message: 'a proposed move needs its detail: one sentence on why this, why now' });
      }
      (a.after ?? []).forEach((id, k) => {
        if (!byId.has(id) || id === a.id) ctx.addIssue({ code: 'custom', path: at(t, 'after', k), message: `no other task or milestone has id "${id}"` });
        else if (byId.get(id).task?.every && !byId.get(id).task.until) ctx.addIssue({ code: 'custom', path: at(t, 'after', k), message: `"${byId.get(id).task.action}" repeats with no end, so nothing can wait on it; give it until` });
      });
      if (a.to && isSelfName(a.to)) {
        ctx.addIssue({ code: 'custom', path: at(t, 'to'), message: 'a message goes to someone else, never the user; the user\'s own work is a plain task' });
      }
      if (a.level && !a.to) ctx.addIssue({ code: 'custom', path: at(t, 'to'), message: 'a task on the ladder (level) is a message: say who it goes to' });
      if (a.every) {
        if (!a.when) ctx.addIssue({ code: 'custom', path: at(t, 'when'), message: 'a repeating task needs when: the first day it comes round' });
        if (a.if || a.level) ctx.addIssue({ code: 'custom', path: at(t, a.if ? 'if' : 'level'), message: 'a repeating task is a routine, not a fork or an escalation; keep if and level for one-off moves' });
        if (a.until && a.when && a.until < a.when) ctx.addIssue({ code: 'custom', path: at(t, 'until'), message: 'until comes before when, so it never comes round' });
      } else if (a.until || a.doneDates) {
        ctx.addIssue({ code: 'custom', path: at(t, a.until ? 'until' : 'doneDates'), message: 'until and doneDates belong to a repeating task; give it every, or drop them' });
      }
      if (a.if && NO_FORK.test(a.action)) {
        ctx.addIssue({
          code: 'custom',
          path: at(t, 'action'),
          message: `"${a.action.match(NO_FORK)[0]}" means the plan goes on unchanged, so this conditional task forks nothing. Make it a move you wouldn't make otherwise; a worry about being sidetracked is a threat risk`,
        });
      }
      if (a.if && 'event' in a.if) eventText(a.if.event, ctx, at(t, 'if', 'event'));
      if (a.if && 'noReply' in a.if) {
        const sent = byId.get(a.if.noReply);
        if (!sent?.task || a.if.noReply === a.id) {
          ctx.addIssue({ code: 'custom', path: at(t, 'if', 'noReply'), message: `no other task has id "${a.if.noReply}"` });
        } else {
          if (!sent.task.to) ctx.addIssue({ code: 'custom', path: at(t, 'if', 'noReply'), message: `"${sent.task.action}" goes to no one, so it can't get a reply; give it a to` });
          if (sent.task.every) ctx.addIssue({ code: 'custom', path: at(t, 'if', 'noReply'), message: `"${sent.task.action}" repeats, so there's no one message to wait on a reply to; escalate a one-off message` });
          if (!a.to || !a.level) ctx.addIssue({ code: 'custom', path: at(t, 'level'), message: 'an escalation says who it goes to (to) and how hard it pushes (level)' });
          if (a.level && sent.task.level && ESCALATION_LEVELS.indexOf(a.level) < ESCALATION_LEVELS.indexOf(sent.task.level)) {
            ctx.addIssue({ code: 'custom', path: at(t, 'level'), message: `escalations climb ${ESCALATION_LEVELS.join(' → ')}; one at "${a.level}" can't follow one at "${sent.task.level}"` });
          }
        }
      }
    }
    // Links never loop: a task can't wait, however indirectly, on itself.
    const state = new Map();
    const loops = (id) => {
      if (state.get(id) === 'done') return false;
      if (state.get(id) === 'open') return true;
      state.set(id, 'open');
      const t = byId.get(id);
      const found = t ? links(t.task ?? t.step).some((n) => byId.has(n) && loops(n)) : false;
      state.set(id, 'done');
      return found;
    };
    for (const [id, t] of byId) {
      if (!state.has(id) && loops(id)) ctx.addIssue({ code: 'custom', path: t.task ? at(t, 'after') : atStep(t, 'after'), message: `"${id}" waits on itself through its links; break the loop` });
    }
  }),
};

export function wordCount(s) {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

// The placeholder success criterion a stub goal carries until intake runs.
export const STUB_CRITERION = 'define success criteria';

// Schema-default stub for a new goal — every array empty, every optional
// section null, goal/successCriteria seeded from the title so the document
// is valid the instant it's written.
export function stubGoal(title) {
  return {
    schemaVersion: 5,
    goal: title,
    successCriteria: [{ text: STUB_CRITERION, kind: 'control' }],
    deadline: null,
    people: [],
    domains: [],
    posture: null,
    plan: null,
    systemsNotes: null,
    riskNotes: [],
    criteriaStatus: [],
    stakeholders: [],
    exposure: [],
    capacity: null,
    forecasts: [],
    experiments: [],
    decisions: [],
    intel: [],
    courses: [],
    prep: [],
    memory: [],
    log: [],
  };
}

export function parseGoalJson(raw) {
  const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
  return goalSchema.parse(data);
}

// Soft reconciliation lint, run after schema validation — not a .refine()
// on the schema itself, since this checks content correctness (does a
// parent's status agree with its children's) rather than shape. A line
// whose milestones are all reached but whose own status lags behind is a
// strong hint, not proof (something in nextActions could still be
// blocking) — so this returns warnings for a skill to weigh, not a hard
// failure.
export function reconcileGoal(data) {
  const warnings = [];
  const names = new Set([...data.people, ...data.stakeholders].map((p) => p.name));
  // Only a record written before the write path kept these apart can hold
  // both; the stakeholder copy is the stale one (ops.mjs writeSection).
  const onSide = new Set(data.people.map((p) => p.name.trim().toLowerCase()));
  for (const s of data.stakeholders) {
    if (onSide.has(s.name.trim().toLowerCase())) {
      warnings.push(`"${s.name}" is in both people and stakeholders; keep them in people only and rewrite stakeholders without them`);
    }
  }
  for (const r of data.riskNotes) {
    if (r.dependsOn && !names.has(r.dependsOn)) {
      warnings.push(`riskNote "${r.item}": dependsOn "${r.dependsOn}" matches no people or stakeholders name`);
    }
  }
  for (const s of data.stakeholders) {
    for (const n of s.reliesOn ?? []) {
      if (!names.has(n)) warnings.push(`stakeholder "${s.name}": reliesOn "${n}" matches no people or stakeholders name`);
    }
  }
  const requirements = new Set((data.systemsNotes?.cog?.requirements ?? []).map((r) => r.label));
  for (const r of data.systemsNotes?.cog?.requirements ?? []) {
    if (r.heldBy && !names.has(r.heldBy)) warnings.push(`requirement "${r.label}": heldBy "${r.heldBy}" matches no people or stakeholders name`);
  }
  for (const line of data.plan?.linesOfOperation ?? []) {
    if (line.hits && !requirements.has(line.hits)) {
      warnings.push(`lineOfOperation "${line.label}": hits "${line.hits}" is no longer a requirement in systemsNotes.cog; rerun systems or rewrite the line`);
    }
    for (const a of line.nextActions) {
      if (a.to && !names.has(a.to)) warnings.push(`task "${a.action}": to "${a.to}" matches no people or stakeholders name`);
    }
    if (line.criticalPath.length > 0 && line.criticalPath.every((s) => milestoneReached(s, data.plan)) && line.status !== 'done') {
      warnings.push(`lineOfOperation "${line.label}": every milestone reached but status is "${line.status ?? 'unset'}"`);
    }
  }
  return warnings;
}

export function safeParseGoalJson(raw) {
  let data;
  try {
    data = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch (err) {
    return { success: false, error: `invalid JSON: ${err.message}` };
  }
  const result = goalSchema.safeParse(data);
  if (result.success) return { success: true, data: result.data };
  const message = result.error.issues
    .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('; ');
  return { success: false, error: message };
}
