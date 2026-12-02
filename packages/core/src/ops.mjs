// Pure goal-mutation operations shared by any front end. Each takes a goal
// document and returns a result object instead of throwing, so an agent tool
// can hand structured errors straight back to the model.

import { goalSchema, reconcileGoal, writeRules, focusLineOf, hasBranch, tasksOf, MEMORY_CAP, NEXT_ACTIONS_MAX, wordCount, occurrenceOf, addDays, DONE_DATES_MAX } from './schema.mjs';
import { plainLanguage } from './readability.mjs';
import { STOPWORDS_BY_LANG, WORDING, goalMaxWords, unElide } from './lang.mjs';

/** @typedef {import('zod').infer<typeof goalSchema>} Goal */
/** @typedef {{ path: string, message: string }} Issue */

// Every top-level key except the version stamp, the change stamps, the
// append-only log and memory (edited entry by entry through remember and
// forget) can be replaced wholesale by whichever skill owns it.
const UNWRITABLE = ['schemaVersion', 'updated', 'memory', 'log'];
export const WRITABLE_KEYS = Object.keys(goalSchema.shape).filter((k) => !UNWRITABLE.includes(k));

const logEntrySchema = goalSchema.shape.log.element;
const memoryEntrySchema = goalSchema.shape.memory.element;
const STATUSES = ['proposed', 'pending', 'done', 'dropped'];

// `log` is append-only but bounded: the page only needs recent history plus
// whichever entry currently drives the focus highlight.
export const LOG_CAP = 30;

/** Newest log entries the model reads each turn, and the window a new note
 * is checked against for repeats. */
export const LOG_RECENT = 5;

const STOPWORDS = new Set([...'the a an and or but of to in on at by for with from as is are was were be been it its this that these those not no nor so if then than into onto over under up out off has have had do does did will would can could should may might must just only also still yet now their there they them our your you his her him she he we who what when where which while'.split(' '), ...Object.values(STOPWORDS_BY_LANG).join(' ').split(' ')]);

const contentWords = (s) => new Set(
  s.toLowerCase().replace(/[^\p{L}\p{N}\s'’-]/gu, ' ').split(/\s+/).map(unElide).filter((w) => w.length > 2 && !STOPWORDS.has(w)),
);

/**
 * Whether two short lines say mostly the same thing: at least 4 content
 * words in common, covering 60% or more of the shorter line's. Catches a
 * restatement in fresh words ("Complaint sent to council, Blackmore copied"
 * against "Complaint lodged with council, Blackmore copied") without
 * flagging two lines that merely share a name.
 */
export function sameLine(a, b) {
  const x = contentWords(a);
  const y = contentWords(b);
  let shared = 0;
  for (const w of x) if (y.has(w)) shared++;
  return shared >= 4 && shared / Math.min(x.size, y.size) >= 0.6;
}

/** The skill that sets the focus, and so the only one whose log entry may
 * name a line for the page to highlight. */
export const FOCUS_SKILL = 'strategy';

/**
 * Whether a log entry sets the focus: it names one, and it came from
 * `strategy` (an entry with no source predates source stamping, when only
 * `strategy` was told to set a focus).
 */
export const isFocusEntry = (e) => e.focus != null && (!e.source || e.source === FOCUS_SKILL);

/** The entry holding the current focus: the newest one that sets a focus.
 * Its `focusLine`, if any, is the line the page highlights; a newer focus
 * with no single line clears the highlight rather than leaving an old one. */
export function currentFocusEntry(entries) {
  for (let i = entries.length - 1; i >= 0; i--) if (isFocusEntry(entries[i])) return entries[i];
  return undefined;
}

/**
 * Keep the newest LOG_CAP entries, but always keep the entry holding the
 * current focus, even if it would otherwise fall outside the cap — the
 * page's highlighter reads it regardless of age.
 */
export function capLog(entries) {
  if (entries.length <= LOG_CAP) return entries;
  const kept = entries.slice(-LOG_CAP);
  const focus = currentFocusEntry(entries);
  return !focus || kept.includes(focus) ? kept : [focus, ...kept];
}

const toIssues = (error, prefix = []) =>
  error.issues.map((i) => ({ path: [...prefix, ...i.path].join('.') || '(root)', message: i.message }));

/**
 * Replace one owned key. Validates against that key's sub-schema, then the
 * whole document. Each key whose value changes is stamped with `now` in
 * `updated`, so a section built on it can tell it has moved since.
 * @param {string} [now] ISO timestamp, defaults to the current time
 * @param {string} [day] YYYY-MM-DD, the date a next action newly done in
 *   this write is stamped with; defaults to the date of `now`
 * @param {{ page?: boolean }} [opts] page: the user's own edit on the page,
 *   which changes one line's text and so skips the rules on the plan's shape
 * @returns {{ ok: true, goal: Goal, warnings: string[] } | { ok: false, errors: Issue[] }}
 */
export function writeSection(goal, key, value, now = new Date().toISOString(), day = now.slice(0, 10), opts = {}) {
  if (!WRITABLE_KEYS.includes(key)) {
    return { ok: false, errors: [{ path: key, message: `not a writable key; expected one of: ${WRITABLE_KEYS.join(', ')}` }] };
  }
  // The goal sentence's word cap (10, or 12 in the other languages) is enforced here, on the write
  // path, rather than in the schema itself — an existing goal written under
  // the old rule must still be readable. Split any parts or conditions
  // (the clause after a dash, etc.) into subGoals instead of packing them
  // into the goal sentence.
  if (key === 'goal' && typeof value === 'string' && wordCount(value) > goalMaxWords(value)) {
    return {
      ok: false,
      errors: [{
        path: 'goal',
        message: `goal must be ${goalMaxWords(value)} words or fewer (got ${wordCount(value)}); move parts or conditions into subGoals instead`,
      }],
    };
  }
  const part = (writeRules[key] ?? goalSchema.shape[key]).safeParse(value);
  if (!part.success) return { ok: false, errors: toIssues(part.error, [key]) };
  const plain = plainLanguage.safeParse(part.data);
  if (!plain.success) return { ok: false, errors: toIssues(plain.error, [key]) };
  // A name lives in `people` or `stakeholders`, never both: two owners
  // writing about one person drift apart, and the stale copy reads as
  // current. `people` wins — someone you now deal with directly has left
  // the stakeholder map — so a stakeholders write naming them is refused,
  // and a people write takes them off the stakeholder list.
  if (key === 'plan') {
    stampDone(part.data, goal.plan, day);
    lowerEvents(part.data, goal);
    if (!opts.page) {
      const errors = planShape(part.data, goal);
      if (errors.length) return { ok: false, errors };
    }
  }
  const changes = { [key]: part.data };
  const moved = [];
  if (key === 'stakeholders') {
    const onSide = new Set(goal.people.map((p) => personKey(p.name)));
    const errors = part.data
      .map((s, i) => ({ s, i }))
      .filter(({ s }) => onSide.has(personKey(s.name)))
      .map(({ s, i }) => ({
        path: `stakeholders.${i}.name`,
        message: `"${s.name}" is already in people; track them there only (drop them here, and put their stance or interest in that person's doing or detail)`,
      }));
    // A dependency points at a party already on the map, this write's or people.
    const known = new Set([...goal.people, ...part.data].map((p) => personKey(p.name)));
    part.data.forEach((s, i) => (s.reliesOn ?? []).forEach((n, k) => {
      if (!known.has(personKey(n))) {
        errors.push({ path: `stakeholders.${i}.reliesOn.${k}`, message: `"${n}" is not in people or stakeholders; add them to the map first, then name them here verbatim` });
      }
    }));
    if (errors.length) return { ok: false, errors };
  }
  if (key === 'systemsNotes' && part.data?.cog) {
    // Who supplies a requirement is someone on the map, so the page can point at them.
    const known = new Set([...goal.people, ...goal.stakeholders].map((p) => personKey(p.name)));
    const errors = part.data.cog.requirements
      .map((r, i) => ({ r, i }))
      .filter(({ r }) => r.heldBy && !known.has(personKey(r.heldBy)))
      .map(({ r, i }) => ({
        path: `systemsNotes.cog.requirements.${i}.heldBy`,
        message: `"${r.heldBy}" is not in people or stakeholders; map them first (stakeholders), then name them here verbatim, or leave heldBy out`,
      }));
    if (errors.length) return { ok: false, errors };
  }
  if (key === 'people') {
    const onSide = new Set(part.data.map((p) => personKey(p.name)));
    changes.stakeholders = goal.stakeholders.filter((s) => {
      if (!onSide.has(personKey(s.name))) return true;
      moved.push(s.name);
      return false;
    });
  }
  const updated = { ...goal.updated };
  for (const [k, v] of Object.entries(changes)) {
    if (JSON.stringify(v) !== JSON.stringify(goal[k])) updated[k] = now;
  }
  const next = goalSchema.safeParse({ ...goal, ...changes, updated });
  if (!next.success) return { ok: false, errors: toIssues(next.error) };
  const warnings = moved.map((n) => `"${n}" taken off stakeholders: they are in people now, so people is their only entry`);
  return { ok: true, goal: next.data, warnings: [...warnings, ...reconcileGoal(next.data)] };
}

const personKey = (name) => name.trim().toLowerCase();

/**
 * Rules on a plan written by a skill. The focus line (else the first) says
 * what happens if it stalls: at least one conditional task. A message goes
 * to someone already in `people` or `stakeholders`, so an escalation names
 * who actually holds the authority. A fork leads to a move that isn't
 * already in the plan unconditionally, or it forks nothing.
 */
// The page writes a conditional task as "if [event] / then [move]", so a
// move that restates its condition ("take a floor job if nothing lands by
// then") says it twice, and an event's "by then" points at nothing above it.
// Skill writes only, like the rest of planShape: a page tap on a plan
// written before these rules still goes through.
const RESTATED = WORDING.restated;
const VAGUE_WHEN = WORDING.vagueWhen;

function planShape(plan, goal) {
  const errors = [];
  const focus = focusLineOf(plan);
  if (!hasBranch(focus)) {
    const li = plan.linesOfOperation.indexOf(focus);
    errors.push({
      path: `plan.linesOfOperation.${li}`,
      message: `"${focus.label}" needs a conditional task (if): an escalation if a message gets no reply, or a fork if something happens, so the plan says what happens if it stalls. If nothing forks, use the event "no [progress] by [date]" with the move "rethink the approach"`,
    });
  }
  const names = new Set([...goal.people, ...goal.stakeholders].map((p) => personKey(p.name)));
  // A dilemma line names the requirement it works on, as systems recorded it.
  const requirements = (goal.systemsNotes?.cog?.requirements ?? []).map((r) => r.label);
  plan.linesOfOperation.forEach((l, li) => {
    if (l.hits && !requirements.some((r) => personKey(r) === personKey(l.hits))) {
      errors.push({
        path: `plan.linesOfOperation.${li}.hits`,
        message: requirements.length
          ? `"${l.hits}" is not a requirement in systemsNotes.cog; name one of: ${requirements.map((r) => `"${r}"`).join(', ')}`
          : `"${l.hits}" names a requirement, but systemsNotes has no centre of gravity yet; run systems first, or leave hits out`,
      });
    }
  });
  const tasks = tasksOf(plan);
  for (const { task, path } of tasks) {
    if (task.to && !names.has(personKey(task.to))) {
      errors.push({
        path: `${path}.to`,
        message: `"${task.to}" is not in people or stakeholders; map who holds the authority first (stakeholders), then name them here verbatim`,
      });
    }
    if (task.if) {
      const restated = task.action.match(RESTATED);
      if (restated) {
        errors.push({
          path: `${path}.action`,
          message: `"${restated[0]}" restates the condition; the page shows it above the move as "if … then …", so write only the move`,
        });
      }
      const vague = 'event' in task.if && task.if.event.match(VAGUE_WHEN);
      if (vague) {
        errors.push({
          path: `${path}.if.event`,
          message: `"${vague[0]}" points at nothing on the page; put the date in by, or name it ("no offer by mid-December")`,
        });
      }
      const twin = tasks.find((o) => !o.task.if && o.task.status !== 'dropped' && (plainKey(o.task.action) === plainKey(task.action) || sameLine(o.task.action, task.action)));
      if (twin) {
        errors.push({
          path: `${path}.action`,
          message: `"${twin.task.action}" already happens whatever the condition, so this conditional task forks nothing; make it a move you'd only make if the condition comes true`,
        });
      }
    }
  }
  // Two forks on one line that wait on the same thing, or on two versions
  // of nothing happening ("no staff offer by mid-December", "no live staff
  // role by then"), leave the user two checks for one question.
  const forks = tasks.filter((t) => t.task.status !== 'dropped' && t.task.if && 'event' in t.task.if);
  forks.forEach((t, i) => {
    const twin = forks.slice(0, i).find((o) => o.li === t.li && (
      plainKey(o.task.if.event) === plainKey(t.task.if.event)
      || sameLine(o.task.if.event, t.task.if.event)
      || (ABSENCE_EVENT.test(o.task.if.event) && ABSENCE_EVENT.test(t.task.if.event))
    ));
    if (twin) {
      errors.push({
        path: `${t.path}.if.event`,
        message: `"${t.task.if.event}" asks the same question as "${twin.task.if.event}" on this line; keep one fork, with the earlier date, or name a different event`,
      });
    }
  });
  return errors;
}

// An event that is something not happening: "no offer by …", "nothing
// signed", "hasn't set a date", or the same in another language ("pas
// d'offre …", "Paolo non ha risposto").
const ABSENCE_EVENT = WORDING.absence;

const plainKey = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const PROPER = new Set('monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december'.split(' '));

/**
 * A fork's event reads after the page's "if" ("if under five residents
 * signed"), so it starts in lower case unless its first word is a name:
 * someone in `people` or `stakeholders`, a day or month, "I", or a word
 * with capitals inside it (TfNSW).
 */
function lowerLead(text, names) {
  const first = text.match(/^[\p{L}'’]+/u)?.[0];
  if (!first || first === 'I' || /\p{Lu}/u.test(first.slice(1))) return text;
  const bare = first.replace(/['’]s$/, '').toLowerCase();
  if (names.has(bare) || PROPER.has(bare)) return text;
  return first[0].toLowerCase() + text.slice(1);
}

const firstNames = (goal) => new Set([...(goal.people ?? []), ...(goal.stakeholders ?? [])].map((p) => personKey(p.name).split(/\s+/)[0]));

/**
 * A move as it reads after the page's "then" ("then take a floor job"):
 * lower case unless its first word is a name, as with a fork's event.
 */
export function afterThen(goal, action) {
  return lowerLead(action, firstNames(goal));
}

function lowerEvents(plan, goal) {
  const names = firstNames(goal);
  for (const { task } of tasksOf(plan)) {
    if (task.if && 'event' in task.if) task.if.event = lowerLead(task.if.event, names);
  }
}

const nextActionsOf = (plan) => (plan?.linesOfOperation ?? []).flatMap((l) => l.nextActions);

/**
 * Keep `doneOn` true to each next action in a rewritten plan: only a done
 * action carries it; one already done in the old plan (matched by its text)
 * keeps the date it was done on, unless the write gives one; one newly done
 * in this write is stamped `day`.
 */
function stampDone(plan, before, day) {
  const wasDone = new Map(nextActionsOf(before).filter((a) => a.status === 'done').map((a) => [a.action, a.doneOn]));
  // A repeating task keeps the days it was done on, as doneOn is kept.
  const ticks = new Map(nextActionsOf(before).filter((a) => a.doneDates?.length).map((a) => [a.action, a.doneDates]));
  for (const a of nextActionsOf(plan)) {
    if (a.every && !a.doneDates && ticks.has(a.action)) a.doneDates = ticks.get(a.action);
    if (a.status !== 'done') delete a.doneOn;
    else if (!a.doneOn && !wasDone.has(a.action)) a.doneOn = day;
    else if (!a.doneOn && wasDone.get(a.action)) a.doneOn = wasDone.get(a.action);
  }
}

/**
 * Append one log entry (the only append path). `writer`, when given, is
 * the skill writing it: it becomes the entry's `source` if none is set,
 * and only `strategy` may name a `focusLine` — anyone else's is dropped
 * with a warning, so a passing log entry can't move the page's highlight.
 */
export function appendLog(goal, entry, writer) {
  const warnings = [];
  if (writer) {
    entry = { source: writer, ...entry };
    if (entry.focusLine && writer !== FOCUS_SKILL) {
      const { focusLine, ...rest } = entry;
      entry = rest;
      warnings.push(`focusLine dropped: only ${FOCUS_SKILL} sets the line the page highlights`);
    }
  }
  const parsed = logEntrySchema.safeParse(entry);
  if (!parsed.success) return { ok: false, errors: toIssues(parsed.error, ['log']) };
  const plain = plainLanguage.safeParse(parsed.data);
  if (!plain.success) return { ok: false, errors: toIssues(plain.error, ['log']) };
  const repeats = repeatedNotes(parsed.data.notes, goal.log.slice(-LOG_RECENT));
  if (repeats.length) return { ok: false, errors: repeats };
  const next = goalSchema.safeParse({ ...goal, log: capLog([...goal.log, parsed.data]) });
  if (!next.success) return { ok: false, errors: toIssues(next.error) };
  return { ok: true, goal: next.data, warnings };
}

/**
 * A log entry records what changed in this exchange. A note that restates
 * one already in the recent log, or another note in the same entry, adds
 * nothing for the user or the model, so it is refused.
 */
function repeatedNotes(notes, recent) {
  const errors = [];
  notes.forEach((n, i) => {
    const twin = notes.slice(0, i).find((m) => sameLine(n, m));
    if (twin) {
      errors.push({ path: `log.notes.${i}`, message: `says the same as another note in this entry ("${twin}"); keep one` });
      return;
    }
    for (const e of [...recent].reverse()) {
      const old = e.notes.find((m) => sameLine(n, m));
      if (old) {
        errors.push({
          path: `log.notes.${i}`,
          message: `repeats the ${e.date}${e.source ? ` ${e.source}` : ''} entry ("${old}"); log only what changed this turn, and leave current state to its owning key`,
        });
        return;
      }
    }
  });
  return errors;
}

/**
 * Keep one thing the user told the advisor. `replaces`, an index into
 * `memory`, updates that entry in place: a correction or a change of mind
 * overwrites what it supersedes rather than sitting beside it. A new entry
 * that says the same as an existing one is refused and pointed at it, and
 * so is one past MEMORY_CAP, so nothing drops off silently.
 * @param {Goal} goal
 * @param {{ kind: string, text: string, replaces?: number }} item
 * @param {string} date YYYY-MM-DD
 */
export function remember(goal, { replaces, ...item }, date) {
  const parsed = memoryEntrySchema.safeParse({ ...item, date });
  if (!parsed.success) return { ok: false, errors: toIssues(parsed.error, ['memory']) };
  const plain = plainLanguage.safeParse(parsed.data);
  if (!plain.success) return { ok: false, errors: toIssues(plain.error, ['memory']) };
  const memory = [...goal.memory];
  if (replaces !== undefined) {
    if (!Number.isInteger(replaces) || !memory[replaces]) {
      return { ok: false, errors: [{ path: 'replaces', message: `no memory entry ${replaces}; there are ${memory.length}` }] };
    }
    memory[replaces] = parsed.data;
  } else {
    const twin = memory.findIndex((m) => sameLine(m.text, parsed.data.text));
    if (twin >= 0) {
      return { ok: false, errors: [{ path: 'memory', message: `entry ${twin} already says this ("${memory[twin].text}"); pass replaces: ${twin} to update it` }] };
    }
    if (memory.length >= MEMORY_CAP) {
      return { ok: false, errors: [{ path: 'memory', message: `memory is full (${MEMORY_CAP}); pass replaces with the entry this one matters more than, or forget one first` }] };
    }
    memory.push(parsed.data);
  }
  const next = goalSchema.safeParse({ ...goal, memory });
  if (!next.success) return { ok: false, errors: toIssues(next.error) };
  return { ok: true, goal: next.data, warnings: [] };
}

/** Drop one memory entry by index: it no longer holds, or the user said so. */
export function forget(goal, index) {
  if (!Number.isInteger(index) || !goal.memory[index]) {
    return { ok: false, errors: [{ path: 'index', message: `no memory entry ${index}; there are ${goal.memory.length}` }] };
  }
  return { ok: true, goal: { ...goal, memory: goal.memory.filter((_, i) => i !== index) }, warnings: [] };
}

const NEXT_ACTION_PATH = /^plan\.linesOfOperation\.\d+\.nextActions\.\d+$/;
const MILESTONE_PATH = /^plan\.linesOfOperation\.\d+\.criticalPath\.\d+/;

/**
 * Flip a single next action or sub-item to proposed/pending/done/dropped
 * ('proposed' is valid on next actions only; the schema rejects it elsewhere).
 * A milestone has no status to flip: it is reached when its tasks are done.
 * `path` is dotted, e.g. "plan.linesOfOperation.0.nextActions.2". A next
 * action flipped to done is stamped `doneOn: today`; any other status
 * clears the stamp. A message flipped to done has gone out, and its
 * `doneOn` starts the wait an escalation of it counts.
 * A repeating task (`every`) stays pending: done and pending tick and
 * untick its current occurrence in `doneDates` instead.
 * @param {string} [today] YYYY-MM-DD
 */
export function setStatus(goal, path, status, today = new Date().toISOString().slice(0, 10)) {
  if (!STATUSES.includes(status)) return { ok: false, errors: [{ path: 'status', message: `must be one of ${STATUSES.join(', ')}` }] };
  const parts = String(path).split('.').filter(Boolean);
  if (MILESTONE_PATH.test(parts.join('.'))) {
    return { ok: false, errors: [{ path, message: 'a milestone has no status of its own: it is reached once the tasks it lists in after are done, so flip those tasks instead' }] };
  }
  const copy = structuredClone(goal);
  let node = copy;
  for (const p of parts) {
    node = node?.[p];
    if (node === undefined) return { ok: false, errors: [{ path, message: `nothing at "${p}"` }] };
  }
  if (typeof node !== 'object' || node === null || !STATUSES.includes(node.status ?? 'pending')) {
    return { ok: false, errors: [{ path, message: 'target is not a sub-item or next action with a proposed/pending/done/dropped status' }] };
  }
  const isTask = NEXT_ACTION_PATH.test(parts.join('.'));
  if (isTask && node.every && node.when && (status === 'done' || status === 'pending') && ['pending', 'done'].includes(node.status)) {
    // A repeating task stays pending: ticking records today against its
    // current occurrence, unticking takes that occurrence's tick back. The
    // tick on its last occurrence before `until` finishes it.
    const occ = occurrenceOf(node, today);
    const dates = (node.doneDates ?? []).filter((d) => d < occ.from);
    if (status === 'done') dates.push(today);
    node.doneDates = dates.slice(-DONE_DATES_MAX);
    if (!node.doneDates.length) delete node.doneDates;
    const last = status === 'done' && !!node.until && addDays(occ.start, node.every) > node.until;
    node.status = last ? 'done' : 'pending';
    if (last) node.doneOn = today;
    else delete node.doneOn;
  } else {
    node.status = status;
    if (isTask) {
      if (status === 'done') node.doneOn ??= today;
      else delete node.doneOn;
    }
  }
  // Turning a move into a proposal is a write of that proposal, so it meets
  // the same rule as write_section (writeRules.plan). Keeping or tossing a
  // proposal that predates the rule stays allowed.
  if (status === 'proposed' && parts[0] === 'plan') {
    const rule = writeRules.plan.safeParse(copy.plan);
    if (!rule.success) return { ok: false, errors: toIssues(rule.error, ['plan']) };
  }
  const next = goalSchema.safeParse(copy);
  if (!next.success) return { ok: false, errors: toIssues(next.error) };
  return { ok: true, goal: next.data, warnings: reconcileGoal(next.data) };
}

/** The task at a next-action path, or an error. */
function taskAt(goal, path) {
  if (!NEXT_ACTION_PATH.test(String(path))) return { error: { path, message: 'not a task in the plan' } };
  const task = nodeAt(goal, path);
  return task ? { task } : { error: { path, message: 'this task is no longer there' } };
}

/** Write one changed task back through writeSection, as a page edit. */
function writeTask(goal, path, change) {
  const plan = structuredClone(goal.plan);
  const [, , li, , ai] = String(path).split('.');
  change(plan.linesOfOperation[Number(li)].nextActions[Number(ai)]);
  return writeSection(goal, 'plan', plan, undefined, undefined, { page: true });
}

/**
 * They answered a message: stamp `replied` with today, which stops any
 * escalation of it from coming due. What they said goes in `reply`
 * through `plan`.
 * @param {string} [today] YYYY-MM-DD
 */
export function markReplied(goal, path, today = new Date().toISOString().slice(0, 10)) {
  const { task, error } = taskAt(goal, path);
  if (error) return { ok: false, errors: [error] };
  if (!task.to) return { ok: false, errors: [{ path, message: 'this task goes to no one, so no reply can come' }] };
  if (task.status !== 'done') return { ok: false, errors: [{ path, message: 'this message has not gone out yet' }] };
  return writeTask(goal, path, (t) => { t.replied = today; });
}

/**
 * Settle a fork: its event happened (the task goes live) or it didn't (the
 * task is dropped). `null` unsettles it, so a mis-tap can be taken back: the
 * task waits on its event again.
 * @param {boolean | null} happened
 */
export function resolveFork(goal, path, happened) {
  const { task, error } = taskAt(goal, path);
  if (error) return { ok: false, errors: [error] };
  if (!task.if || !('event' in task.if)) return { ok: false, errors: [{ path, message: 'this task waits on no event' }] };
  if (happened === null && task.status === 'done') return { ok: false, errors: [{ path, message: 'this move is done; untick it first' }] };
  return writeTask(goal, path, (t) => {
    if (happened === null) {
      delete t.if.happened;
      if (t.status === 'dropped') t.status = 'pending';
    } else if (happened) t.if.happened = true;
    else t.status = 'dropped';
  });
}

const LABELS = { riskNotes: 'risk', criteriaStatus: 'criteria', successCriteria: 'criteria', stakeholders: 'stakeholder', systemsNotes: 'systems notes' };
const label = (k) => LABELS[k] ?? k.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();

function taskStats(plan) {
  let tasks = 0;
  const statuses = [];
  for (const line of plan?.linesOfOperation ?? []) {
    for (const a of line.nextActions) { tasks++; statuses.push(a.status); }
  }
  return { tasks, statuses };
}

/** Short human-readable summary of what changed between two goal documents. */
export function summarizeChange(before, after) {
  const out = [];
  for (const key of Object.keys(goalSchema.shape)) {
    // domains isn't drawn on the page, so its change has nothing to show.
    if (key === 'schemaVersion' || key === 'updated' || key === 'domains') continue;
    const a = before[key];
    const b = after[key];
    if (JSON.stringify(a) === JSON.stringify(b)) continue;
    if (key === 'plan') {
      const x = taskStats(a);
      const y = taskStats(b);
      const delta = y.tasks - x.tasks;
      const flips = y.statuses.filter((s, i) => x.statuses[i] !== undefined && x.statuses[i] !== s).length;
      if (delta) out.push(`${delta > 0 ? '+' : ''}${delta} tasks`);
      if (flips) out.push(`${flips} status ${flips === 1 ? 'change' : 'changes'}`);
      if (!delta && !flips) out.push('plan updated');
    } else if (Array.isArray(b)) {
      const delta = b.length - (a?.length ?? 0);
      out.push(delta ? `${delta > 0 ? '+' : ''}${delta} ${label(key)}` : `${label(key)} updated`);
    } else {
      out.push(`${label(key)} updated`);
    }
  }
  return out;
}

// Every line the page draws from the goal: which field of the node at
// that path holds its text (none: the node is the string itself; a
// function: it depends on the node), and whether the user may edit it in
// place. Names stay chat-only (they keep people and stakeholders apart),
// and a decided decision changes only through `decide`.
const LINES = [
  { re: /^goal$/, edit: true },
  { re: /^subGoals\.\d+$/, edit: true },
  { re: /^successCriteria\.\d+$/, field: 'text', edit: true },
  { re: /^plan\.linesOfOperation\.\d+\.nextActions\.\d+$/, field: 'action', edit: true },
  { re: /^plan\.linesOfOperation\.\d+\.criticalPath\.\d+$/, field: 'label', edit: true },
  { re: /^riskNotes\.\d+$/, field: 'item', edit: true },
  { re: /^people\.\d+$/, field: 'name', edit: false },
  { re: /^people\.\d+\.doing$/, edit: true },
  { re: /^decisions\.\d+$/, field: (d) => (d?.status === 'open' ? 'question' : 'choice'), edit: (d) => d?.status === 'open' },
];

const lineRule = (path) => LINES.find(({ re }) => re.test(String(path)));
const nodeAt = (goal, path) => String(path).split('.').reduce((n, p) => (n == null ? n : n[p]), goal);
const fieldOf = (rule, node) => (typeof rule.field === 'function' ? rule.field(node) : rule.field);

/** Whether the line at `path` can be edited in place on the page. With a
 * goal, also whether this particular line can (an open decision, not a
 * decided one). */
export function isEditableLine(path, goal) {
  const rule = lineRule(path);
  if (!rule) return false;
  if (typeof rule.edit !== 'function') return rule.edit;
  return goal === undefined || rule.edit(nodeAt(goal, path));
}

/** The text of the line at `path`, or undefined if there's nothing there. */
export function lineText(goal, path) {
  const rule = lineRule(path);
  if (!rule) return undefined;
  const node = nodeAt(goal, path);
  const field = fieldOf(rule, node);
  const text = field ? node?.[field] : node;
  return typeof text === 'string' ? text : undefined;
}

/**
 * The user's own edit of one line's text on the page. Goes through
 * writeSection on the line's top-level key, so it meets every rule a skill
 * write does and stamps `updated`. `expected` is the text the user started
 * from: if the line has changed since (a turn rewrote it), the edit is
 * refused rather than landing on whatever now sits at that path.
 */
export function editLine(goal, path, value, expected) {
  const rule = lineRule(path);
  if (!rule?.edit) return { ok: false, errors: [{ path, message: 'this line cannot be edited on the page' }] };
  const text = String(value ?? '').trim();
  if (!text) return { ok: false, errors: [{ path, message: 'a line needs some text' }] };
  const current = lineText(goal, path);
  if (current === undefined) return { ok: false, errors: [{ path, message: 'this line is no longer there' }] };
  if (!isEditableLine(path, goal)) return { ok: false, errors: [{ path, message: 'this line can only change through the chat now' }] };
  if (expected !== undefined && current !== expected) {
    return { ok: false, errors: [{ path, message: 'this line just changed. Reopen it to edit' }] };
  }
  const [key, ...rest] = String(path).split('.');
  const write = (v) => writeSection(goal, key, v, undefined, undefined, { page: true });
  if (!rest.length) return write(text);
  const copy = structuredClone(goal[key]);
  const field = fieldOf(rule, nodeAt(goal, path));
  if (field) {
    rest.reduce((n, p) => n[p], copy)[field] = text;
  } else {
    rest.slice(0, -1).reduce((n, p) => n[p], copy)[rest.at(-1)] = text;
  }
  return write(copy);
}

/** The user adds a move of their own to a line of the plan: pending, theirs. */
export function addNextAction(goal, lineIndex, value) {
  const text = String(value ?? '').trim();
  if (!text) return { ok: false, errors: [{ path: 'action', message: 'a move needs some text' }] };
  const line = goal.plan?.linesOfOperation?.[lineIndex];
  if (!line) return { ok: false, errors: [{ path: `plan.linesOfOperation.${lineIndex}`, message: 'no such line in the plan' }] };
  if (line.nextActions.length >= NEXT_ACTIONS_MAX) {
    return { ok: false, errors: [{ path: `plan.linesOfOperation.${lineIndex}.nextActions`, message: `this line already has ${NEXT_ACTIONS_MAX} moves` }] };
  }
  const plan = structuredClone(goal.plan);
  plan.linesOfOperation[lineIndex].nextActions.push({ action: text, who: 'me', status: 'pending' });
  return writeSection(goal, 'plan', plan, undefined, undefined, { page: true });
}
