import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stubGoal, writeSection, setStatus, occurrenceOf, dueOn, streakOf, taskState, suggestSkills } from '../src/index.mjs';

// A repeating task: one task with `every`, from `when`, ticked into doneDates.
const fork = { action: 'Rethink the plan', who: 'me', if: { event: 'no progress at all', by: '2026-12-31' } };
const planWith = (...tasks) => ({ linesOfOperation: [{ label: 'Train', criticalPath: [], nextActions: [...tasks, fork] }] });
const run = (over) => ({ id: 'run', action: 'Run 5k', who: 'me', when: '2026-11-02', every: 2, ...over });
const errs = (r) => (r.ok ? [] : r.errors.map((e) => `${e.path}: ${e.message}`));
const PATH = 'plan.linesOfOperation.0.nextActions.0';
const write = (...tasks) => {
  const r = writeSection(stubGoal('Run a half marathon'), 'plan', planWith(...tasks));
  assert.deepEqual(errs(r), []);
  return r.goal;
};
const task = (g) => g.plan.linesOfOperation[0].nextActions[0];

test('an occurrence comes round every n days from when, and a tick covers only the current one', () => {
  const t = run();
  assert.deepEqual(occurrenceOf(t, '2026-11-01'), { start: '2026-11-02', from: '2026-11-01', done: false, due: '2026-11-02', over: false });
  assert.equal(occurrenceOf(t, '2026-11-05').start, '2026-11-04');
  assert.equal(dueOn(t, '2026-11-05'), '2026-11-04');
  const ticked = run({ doneDates: ['2026-11-04'] });
  assert.equal(occurrenceOf(ticked, '2026-11-05').done, true);
  assert.equal(dueOn(ticked, '2026-11-05'), '2026-11-06');
  // The next occurrence starts fresh: the old tick doesn't cover it.
  assert.equal(occurrenceOf(ticked, '2026-11-06').done, false);
  assert.equal(dueOn({ action: 'one-off', when: '2026-11-03' }, '2026-11-05'), '2026-11-03');
  assert.equal(occurrenceOf({ action: 'one-off', when: '2026-11-03' }, '2026-11-05'), null);
});

test('a ticked occurrence reads done until the next comes round, so it is not the move to make', () => {
  const plan = planWith(run({ status: 'pending', doneDates: ['2026-11-04'] }));
  assert.equal(taskState(plan.linesOfOperation[0].nextActions[0], plan, '2026-11-05'), 'done');
  assert.equal(taskState(plan.linesOfOperation[0].nextActions[0], plan, '2026-11-06'), 'live');
  const ended = planWith(run({ status: 'pending', until: '2026-11-05', doneDates: ['2026-11-04'] }));
  assert.equal(taskState(ended.linesOfOperation[0].nextActions[0], ended, '2026-11-20'), 'done');
});

test('ticking and unticking record the current occurrence and leave the task pending', () => {
  const g = write(run());
  const ticked = setStatus(g, PATH, 'done', '2026-11-05');
  assert.equal(ticked.ok, true);
  assert.equal(task(ticked.goal).status, 'pending');
  assert.deepEqual(task(ticked.goal).doneDates, ['2026-11-05']);
  assert.equal(task(ticked.goal).doneOn, undefined);
  // Ticking twice in one occurrence records it once.
  assert.deepEqual(task(setStatus(ticked.goal, PATH, 'done', '2026-11-05').goal).doneDates, ['2026-11-05']);
  const next = setStatus(ticked.goal, PATH, 'done', '2026-11-06');
  assert.deepEqual(task(next.goal).doneDates, ['2026-11-05', '2026-11-06']);
  const undone = setStatus(next.goal, PATH, 'pending', '2026-11-06');
  assert.deepEqual(task(undone.goal).doneDates, ['2026-11-05']);
  assert.equal(task(setStatus(ticked.goal, PATH, 'pending', '2026-11-05').goal).doneDates, undefined);
  // A tick a day before the first occurrence counts toward it.
  const early = setStatus(g, PATH, 'done', '2026-11-01');
  assert.equal(occurrenceOf(task(early.goal), '2026-11-01').done, true);
});

test('the tick on the last occurrence before until finishes the task', () => {
  const g = write(run({ until: '2026-11-07' }));
  const mid = setStatus(g, PATH, 'done', '2026-11-04');
  assert.equal(task(mid.goal).status, 'pending');
  const last = setStatus(mid.goal, PATH, 'done', '2026-11-06');
  assert.equal(task(last.goal).status, 'done');
  assert.equal(task(last.goal).doneOn, '2026-11-06');
  const back = setStatus(last.goal, PATH, 'pending', '2026-11-06');
  assert.equal(task(back.goal).status, 'pending');
  assert.equal(task(back.goal).doneOn, undefined);
});

test('a streak counts occurrences kept in a row and breaks on a missed one', () => {
  assert.equal(streakOf(run({ doneDates: ['2026-11-02', '2026-11-04', '2026-11-06'] }), '2026-11-07'), 3);
  // Today's occurrence is still open, so the streak stands.
  assert.equal(streakOf(run({ doneDates: ['2026-11-02', '2026-11-04'] }), '2026-11-06'), 2);
  // A whole occurrence went by unticked.
  assert.equal(streakOf(run({ doneDates: ['2026-11-02', '2026-11-04'] }), '2026-11-09'), 0);
  assert.equal(streakOf(run({ doneDates: ['2026-11-02', '2026-11-08'] }), '2026-11-09'), 1);
  assert.equal(streakOf(run(), '2026-11-09'), 0);
});

test('the write path keeps a repeating task a plain routine', () => {
  const goal = stubGoal('Run a half marathon');
  const bad = (t) => errs(writeSection(goal, 'plan', planWith(t))).join(' | ');
  assert.match(bad(run({ when: undefined })), /needs when/);
  assert.match(bad(run({ if: { event: 'it rains' } })), /routine, not a fork/);
  assert.match(bad(run({ until: '2026-10-01' })), /until comes before when/);
  assert.match(bad({ action: 'Once', who: 'me', until: '2026-12-01' }), /belong to a repeating task/);
  const milestone = { linesOfOperation: [{ label: 'Train', criticalPath: [{ id: 'fit', label: 'Fit', after: ['run'] }], nextActions: [run(), fork] }] };
  assert.match(errs(writeSection(goal, 'plan', milestone)).join(' '), /never reaches a milestone/);
  const bounded = { linesOfOperation: [{ label: 'Train', criticalPath: [{ id: 'fit', label: 'Fit', after: ['run'] }], nextActions: [run({ until: '2026-12-01' }), fork] }] };
  assert.deepEqual(errs(writeSection(goal, 'plan', bounded)), []);
  const waits = planWith(run(), { action: 'Enter the race', who: 'me', after: ['run'] });
  assert.match(errs(writeSection(goal, 'plan', waits)).join(' '), /nothing can wait on it/);
});

test('a rewritten plan keeps the days a repeating task was done', () => {
  const g = write(run());
  const ticked = setStatus(g, PATH, 'done', '2026-11-04').goal;
  const again = writeSection(ticked, 'plan', planWith(run({ every: 3 })));
  assert.deepEqual(task(again.goal).doneDates, ['2026-11-04']);
});

test('only the current occurrence counts toward overdue', () => {
  const defined = writeSection(stubGoal('Run a half marathon'), 'successCriteria', [{ text: 'Finish the race', kind: 'control' }]).goal;
  const g = writeSection(defined, 'plan', planWith(run({ every: 7 }))).goal;
  // Due 2 Nov, unticked on 5 Nov: one overdue move, not a pile.
  assert.ok(suggestSkills(g, '2026-11-05').some((s) => s.say?.id === 'catchUp' && s.say.count === 1));
  const ticked = setStatus(g, PATH, 'done', '2026-11-05').goal;
  assert.ok(!suggestSkills(ticked, '2026-11-06').some((s) => s.say?.id === 'catchUp'));
});
