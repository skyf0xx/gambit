import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stubGoal, writeSection, reconcileGoal, goalSchema, suggestSkills, LAYERS, LEVERAGE, RESPONSES } from '../src/index.mjs';

// Power analysis: who stands behind the visible decision, what the opposing
// system's strength rests on, and plan lines built as dilemmas against it.

const sh = (name, extra = {}) => ({ name, power: 'high', stanceCurrent: 'against', stanceTarget: 'neutral', via: 'public records', ...extra });

const defined = { ...stubGoal('g'), successCriteria: [{ text: 'Bill withdrawn', kind: 'influence' }] };

const mapped = () => writeSection(defined, 'stakeholders', [
  sh('Finance committee', { layer: 'front', evidence: 'documented', reliesOn: ['Treasury'] }),
  sh('Treasury', { layer: 'handler', evidence: 'documented', reliesOn: ['Lenders'] }),
  sh('Lenders', { layer: 'puppeteer', evidence: 'reported' }),
]).goal;

const cog = {
  of: 'Ruling coalition',
  label: 'Buying loyalty along ethnic lines',
  requirements: [
    { label: 'Tender money', heldBy: 'Treasury', vulnerable: true },
    { label: 'Ethnic vote blocs', vulnerable: true },
    { label: 'Loyal police', vulnerable: false },
  ],
};
const notes = { schwerpunkt: 'Tender secrecy', confidence: 'moderate', topFindings: [], cog, lastReviewed: '2026-10-01' };

const dilemma = (forks = []) => ({
  linesOfOperation: [{
    label: 'Tender list',
    hits: 'Tender money',
    leverage: 'information',
    criticalPath: [],
    nextActions: [
      { id: 'publish', action: 'Publish the first tender list', who: 'me', when: '2026-10-20' },
      { action: 'Rethink the approach', who: 'me', if: { event: 'no tender cancelled by March', by: '2027-03-01' } },
      ...forks,
    ],
  }],
});

test('the new fields are optional: a record without them still reads', () => {
  assert.equal(goalSchema.safeParse(defined).success, true);
  assert.deepEqual(LAYERS, ['front', 'handler', 'puppeteer']);
  assert.equal(LEVERAGE[0], 'parameter');
  assert.ok(RESPONSES.includes('coopt'));
});

test('a stakeholder placed behind the decision says how that is known', () => {
  const r = writeSection(defined, 'stakeholders', [sh('Lenders', { layer: 'puppeteer' })]);
  assert.equal(r.ok, false);
  assert.equal(r.errors[0].path, 'stakeholders.0.evidence');
  assert.match(r.errors[0].message, /intel/);
  assert.equal(writeSection(defined, 'stakeholders', [sh('Lenders', { layer: 'puppeteer', evidence: 'inferred' })]).ok, false);
  assert.equal(writeSection(defined, 'stakeholders', [sh('Lenders', { layer: 'puppeteer', evidence: 'reported' })]).ok, true);
});

test('reliesOn names a party on the map, never itself', () => {
  const g = mapped();
  assert.deepEqual(g.stakeholders[0].reliesOn, ['Treasury']);
  const ghost = writeSection(defined, 'stakeholders', [sh('Treasury', { reliesOn: ['Shadow bank'] })]);
  assert.equal(ghost.ok, false);
  assert.equal(ghost.errors[0].path, 'stakeholders.0.reliesOn.0');
  const self = writeSection(defined, 'stakeholders', [sh('Treasury', { reliesOn: ['treasury'] })]);
  assert.equal(self.ok, false);
  // Someone in people counts as on the map.
  const withPeople = { ...defined, people: [{ name: 'Our lawyer', status: 'confirmed', doing: 'files the case' }] };
  assert.equal(writeSection(withPeople, 'stakeholders', [sh('Court', { reliesOn: ['Our lawyer'] })]).ok, true);
});

test('systems records the opposing centre of gravity; heldBy names a party on the map', () => {
  const g = mapped();
  const ok = writeSection(g, 'systemsNotes', notes);
  assert.equal(ok.ok, true);
  assert.equal(ok.goal.systemsNotes.cog.requirements.length, 3);
  const stranger = writeSection(g, 'systemsNotes', { ...notes, cog: { ...cog, requirements: [{ label: 'Credit', heldBy: 'Bondholders', vulnerable: true }] } });
  assert.equal(stranger.ok, false);
  assert.equal(stranger.errors[0].path, 'systemsNotes.cog.requirements.0.heldBy');
  const twice = writeSection(g, 'systemsNotes', { ...notes, cog: { ...cog, requirements: [{ label: 'Credit', vulnerable: true }, { label: 'credit', vulnerable: false }] } });
  assert.equal(twice.ok, false);
  assert.equal(writeSection(g, 'systemsNotes', { ...notes, cog: { ...cog, requirements: [] } }).ok, false);
});

test('a dilemma line names a requirement systems recorded', () => {
  const g = writeSection(mapped(), 'systemsNotes', notes).goal;
  assert.equal(writeSection(g, 'plan', dilemma()).ok, true);
  const off = dilemma();
  off.linesOfOperation[0].hits = 'Media';
  const r = writeSection(g, 'plan', off);
  assert.equal(r.ok, false);
  assert.equal(r.errors[0].path, 'plan.linesOfOperation.0.hits');
  assert.match(r.errors[0].message, /"Tender money"/);
  // With no centre of gravity yet, the line is pointed at systems.
  const early = writeSection(mapped(), 'plan', dilemma());
  assert.equal(early.ok, false);
  assert.match(early.errors[0].message, /run systems first/);
  // A page edit isn't held to it, like the rest of the plan's shape.
  assert.equal(writeSection(mapped(), 'plan', dilemma(), undefined, undefined, { page: true }).ok, true);
});

test('a fork names the opponent response it answers', () => {
  const bad = dilemma([{ action: 'File habeas corpus within hours', who: 'me', if: { event: 'organizers abducted', response: 'arrest' } }]);
  const g = writeSection(mapped(), 'systemsNotes', notes).goal;
  assert.equal(writeSection(g, 'plan', bad).ok, false);
  const good = dilemma([{ action: 'File habeas corpus within hours', who: 'me', if: { event: 'organizers abducted', response: 'repress' } }]);
  assert.equal(writeSection(g, 'plan', good).ok, true);
});

test('reconcileGoal warns when a link outlives what it points at', () => {
  const g = writeSection(writeSection(mapped(), 'systemsNotes', notes).goal, 'plan', dilemma()).goal;
  assert.deepEqual(reconcileGoal(g), []);
  const moved = { ...g, systemsNotes: { ...notes, cog: { ...cog, requirements: [{ label: 'Credit', vulnerable: true }] } }, stakeholders: g.stakeholders.slice(0, 1) };
  const w = reconcileGoal(moved);
  assert.ok(w.some((x) => /reliesOn "Treasury"/.test(x)));
  assert.ok(w.some((x) => /hits "Tender money" is no longer a requirement/.test(x)));
});

test('a dilemma line with no answer ready for a crackdown or a co-option is due', () => {
  const base = writeSection(mapped(), 'systemsNotes', notes).goal;
  const bare = writeSection(base, 'plan', dilemma()).goal;
  const due = suggestSkills(bare, '2026-10-10').filter((d) => d.say.id === 'answerRepress' || d.say.id === 'answerCoopt');
  assert.deepEqual(due.map((d) => d.say), [{ id: 'answerRepress', label: 'Tender list' }]);
  assert.match(due[0].why, /no answer ready if they crack down/);

  const repress = { action: 'File habeas corpus within hours', who: 'me', if: { event: 'organizers abducted', response: 'repress' } };
  const coopt = { action: 'Answer in public with our conditions', who: 'me', if: { event: 'a dialogue forum is offered', response: 'coopt' } };
  const half = writeSection(base, 'plan', dilemma([repress])).goal;
  assert.deepEqual(suggestSkills(half, '2026-10-10').filter((d) => /^answer(Repress|Coopt)$/.test(d.say.id)).map((d) => d.say.id), ['answerCoopt']);
  const full = writeSection(base, 'plan', dilemma([repress, coopt])).goal;
  assert.equal(suggestSkills(full, '2026-10-10').some((d) => /^answer(Repress|Coopt)$/.test(d.say.id)), false);
  // A line that isn't a dilemma asks nothing of the kind.
  const plain = dilemma();
  delete plain.linesOfOperation[0].hits;
  assert.equal(suggestSkills(writeSection(base, 'plan', plain).goal, '2026-10-10').some((d) => /^answer(Repress|Coopt)$/.test(d.say.id)), false);
});

test('a wargame finding is a risk of its own source', () => {
  assert.equal(writeSection(defined, 'riskNotes', [{ item: 'They concede the loudest row and keep the money', source: 'wargame', accepted: false }]).ok, true);
});
