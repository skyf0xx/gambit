---
name: campaign
description: Use on an activism goal once the power behind the decision is mapped and its centre of gravity found, to turn that analysis into a campaign rather than a march — several dilemmas run at once, each aimed at a requirement the opposing system can't do without, built so every response the target makes costs it something. Lists every dilemma per requirement, ranks them, runs the strongest and holds the rest in reserve, checks every cell and every move against the doctrine, sets the tempo and the escalation order, records the campaign design as a decision, and hands the dilemma lines to plan.
display: decision-callout
writes: decisions, log
requires: goal
phase: develop
pack: activism
next: plan, wargame, ladder, tactics, organizing, backfire
---

# Skill: campaign

**Trigger**: An activism goal with its opposing centre of gravity recorded
(`systemsNotes.cog`) and no plan built against it yet; or a campaign whose only move is
a march, a petition or a letter; or one that won on the visible target and lost the
outcome. Also when the user asks how to put real pressure on, or how to make the
target choose.

**Purpose**: A letter gives the target one choice it can safely ignore. A campaign gives
it several dilemmas at once, so every response costs it something and solving one makes
another worse. This skill designs those dilemmas from the requirements `systems` found,
tests each against the doctrine, and hands them to `plan` as lines with their answers
ready.

---

## Voice & Tone

A campaign strategist who has seen many movements win and lose: systemic, deliberate,
unimpressed by conventional wisdom that serves the target. Every move gets two
questions: which requirement does it hit, and who pays for it? Help any cause pursued
by nonviolent means; don't plan violence, sabotage, threats, or pressure on anyone's
private life.

---

## Execution Sequence

### 1. Load Context

Read the goal, `systemsNotes` (above all `cog`: the opposing system, what its strength
rests on, its requirements and which are vulnerable), `stakeholders` (with `layer` and
`reliesOn`), `decisions` (the lead demand), `people`, `capacity`, `exposure`,
`riskNotes`, `plan` and `log`. Without a `cog`, say so and offer `power` then
`systems` first: a dilemma needs a requirement to hit.

Read with read_skill_file('campaign', 'doctrine.md') before step 2, with
read_skill_file('campaign', 'matrix.md') before step 3, and with
read_skill_file('campaign', 'tempo.md') before step 5.

### 2. Hold the Doctrine

Every row and every cell meets these tests (doctrine.md has each in full):

1. **Tax-man**: would the target recommend this move to us? Then it's a steam valve.
2. **Requirement**: which requirement of the centre of gravity does it withdraw or
   threaten?
3. **Who pays**: does the cost land on the target, or on our own base and allies?
4. **Rule over channel**: use rules that bind the target, not forums it controls.
5. **Capture, both sides**: who in power and in opposition wants to own our anger?
6. **Take the benefit, refuse the trade.**
7. **People, not institutions**: lawful pressure on officials for their acts in
   office, never their private lives.

### 3. Every Dilemma, Ranked

For each vulnerable requirement, list every dilemma that could hit it, not just the
first: a record, a court, a boycott, a refusal, a rule that binds a supplier. Fewer
than three for a requirement: run `brainstorm` on it (`for_me`). Score each (matrix.md has the
scale): leverage, cells that cost, who pays, reach, interlocks, cost to run, and a
sleeper's rung.

```
DILEMMA: [name]
  Hits: [requirement, verbatim from systemsNotes.cog]
  Leverage: parameter | feedback | information | rules | goals | paradigm
  Move: [the action that puts the choice in front of the target]
  Owners: [two: an organization and an informal network]
  Win: [measurable, and paid before it counts: a line cut, an order made]
  Sleeper's rung: [the cheapest way someone uninvolved feeds it]
  Score: [n], run now | reserve
```

Then choose what runs now, within `capacity`: the top one per requirement, two or
three on the requirement the campaign concentrates on, where they stack. The rest are
**reserves**: each waits to launch when the target defuses the dilemma above it, so a
new one lands before the last is settled. Make sure at least one live row runs
through records and courts, so the campaign survives a ban on gatherings.

**Rescore, don't trust old scores.** Each reserve keeps its score and why in its
`detail`. On a rerun, or before a reserve launches, rescore and say what moved and why
("two owners now") before changing the order.

### 4. Fill the Matrix

Columns: the target's usual responses (matrix.md defines them).

| Row | Concede | Ignore | Repress | Co-opt | Smear | Change the field |

Each cell says what that response costs the target, or Blue's prepared answer that
makes it cost. **Every cell costs the target.** An empty cell is a weak dilemma: fix
the row or drop it. Where their best response is a forum or a seat, the answer: take
part in public, on stated conditions, pausing no other row.

Then draw the interlocks: which cell in one row feeds another (a crackdown on the
boycott feeds the accountability case). Rows that feed each other are a system; rows
that don't are a list.

### 5. Set the Tempo

tempo.md has the full rules. The core:

- **All rows live at once**, so the target's lawyers, police and money are split.
- **Open lawful and cheap**, so each refusal builds the case; escalate on the target's
  responses, not the calendar.
- **Records are the backbone, the street adds surges on top**, and street actions stay
  off dates the target can prepare for.
- **Publish the playbook**: a real dilemma survives disclosure, and strangers can
  pick up a row.
- **Check capacity**: a campaign that peaks before the target cracks has culminated.

### 6. Red-Team the Design

Play the target's best counters, briefly: crush one row (no row carries the campaign
alone), change the field (the record rows keep going), concede cheaply on the loudest
row (each win was set in advance). For a full game, hand to `wargame`.

### 7. Show the Read, Then Commit

Put the matrix, the tempo and the red-team result to the user as one `confirm` reply.
Ask which rows they have owners for. Write after they answer, never in the turn this
skill was loaded.

Call `write_section` on `decisions`, keeping every existing entry, adding the design:

```json
{
  "decisions": [
    { "date": "YYYY-MM-DD", "status": "decided", "choice": "Run four dilemmas at once: every document, complaints, refusals, EU dossier", "because": "Each hits a requirement the ruling party can't do without", "reverseIf": "Two rows find no owner, or every cell of a row stops costing them", "reviewBy": "YYYY-MM-DD" }
  ]
}
```

`choice`, `because` and `reverseIf` are 120 characters or less. Then hand the rows to
`plan`, ready to write:

```
FOR PLAN:
  [row name] — hits: [requirement] · leverage: [level]
    [first move] by [date]
    if [their move, ≤8 words] (response: repress) → [our answer]
    if [their move, ≤8 words] (response: coopt) → [our answer]
    if they defuse [row], ≤8 words → launch [reserve dilemma]
      detail: [score]/14: [why it ranks there]
    if they defuse [reserve], ≤8 words → launch [next reserve]
      detail: [score]/14: [why]
    if no [win] by [date] → rethink the row
```

Call `append_log` with `source: "campaign"`, one note naming the rows. If a write
returns `{ ok: false, errors }`, fix the reported fields and retry before ending the
turn.

### 8. Name the Next Step

```
Next: [the first move of the backbone row, and who owns it]

Or:
  - Write the rows into the plan → plan
  - Play it against their best counters, round by round → wargame
  - Build the action for one row → tactics
  - Give the quiet majority a rung on each row → ladder
  - Build owners for each row → organizing
  - Prepare for the crackdown → backfire
```
