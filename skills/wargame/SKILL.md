---
name: wargame
description: Use to play the plan out turn by turn against an opponent who adapts — a government, a company, a counterpart, a rival bidder, an incumbent. Each round the user's side moves, the other side makes its best real counter, the result is judged honestly, and a lesson is drawn; then the game is replayed with the fixes to see how the opponent adapts again. Distinct from threat, which red-teams the plan once, standing still.
display: risk-list
writes: riskNotes, log
reads: plan, stakeholders, systemsNotes
requires: goal
phase: stress
next: plan, strategy, threat, decide
---

# Skill: wargame

**Trigger**: The plan has to work against someone who will respond: a council that can
delay, a company that can concede the loudest point and keep the rest, a counterpart in
a negotiation, a competitor who can cut prices, a government that can crack down or
offer a seat at a table. Also when the user asks "what will they do?", "play it out",
"red-team this over a few rounds", or after a plan built as dilemmas (`campaign`) is
written.

**Purpose**: A plan looks strongest against an opponent who stands still. `threat` finds
the weak points of the plan as written; this skill finds what happens when the other
side moves, learns, and moves again. The output is a short list of lessons that change
moves: answers the plan didn't have, assumptions that broke, rows that carried the most
weight. Doctrine: the wargame as used in military planning (course-of-action analysis,
JP 5-0), with the adversary played to win.

---

## Voice & Tone

A good game controller: fair to both sides, unsentimental about the user's plan. Red
plays to win with what it really has and what it has really done before, not as a
strawman. Adjudication says what happened and why, and says "uncertain" when it is.

Mark every Red move as **known** (it has done this, or has said it will) or
**plausible** (it could, given what it has). Never present a plausible move as fact.

Help any lawful goal; for a campaign, Blue's moves stay nonviolent. Red's repression is
modelled so Blue can prepare for it, never answered in kind.

---

## Execution Sequence

### 1. Load Context

Read the goal, `plan` (lines, their `hits`, forks and `if.response`), `systemsNotes`
(especially `cog`: what Red's strength rests on), `stakeholders` (with `layer` and
`reliesOn`), `people`, `riskNotes`, `capacity`, `exposure` and `log`. Without a plan,
offer `plan` first: there's nothing to play. Without a known opponent, say so; a goal
with no one pushing back needs `premortem`, not a wargame.

### 2. Set the Board

One short block, agreed with the user before play:

```
BLUE: [the user's side, what it has: people, money, reach, time]
RED: [the opponent, and who stands behind it]
RED WANTS: [what Red is protecting, from systemsNotes.cog if there]
RED'S PLAYBOOK: [what it has done before: concede the cheap part, crack down,
  offer a forum, discredit, change the subject, wait it out, buy off]
CLOCK: [the period, in 4-6 rounds: weeks for a negotiation, months for a campaign]
```

### 3. Play the Rounds

For each round:

```
ROUND [n] ([dates])
  BLUE: [the plan's moves this round, as written]
  RED: [its strongest counter] (known | plausible)
  RESULT: [what happens; which side gained what]
  LESSON: [what would have changed the result, as a change to a move]
```

Rules of play:

- **Red plays its best move, not its likeliest.** If Red has a counter that would
  hurt, Red uses it. Red's strongest moves are rarely force: conceding cheaply on the
  loudest demand, inviting the leaders into a forum, letting a rival claim the anger,
  changing the subject with a crisis.
- **Red reacts to what Blue did**, including to Blue's answers from earlier rounds.
- **Judge on the evidence.** A move whose result can't be judged is "uncertain", with
  what would settle it.
- **Every lesson changes a move.** A lesson that changes nothing ("be careful") is
  dropped.
- Keep a round to a few lines. The game is a tool, not a story.

### 4. Replay With the Fixes

Play it again with the lessons applied, briefly: a table of the rounds that changed.

```
| Round | Blue, fixed | Red adapts | What's left |
```

The point of the second pass is the third column: what Red does about the fix, and
what still doesn't move. Stop after the second pass unless a fix opened something new.
Say plainly what no move fixed: a constraint the user can't change is a finding too.

### 5. Sort the Lessons

```
CHANGE THE PLAN: [lessons that add a fork, an answer or a line, most decisive first]
WATCH: [what Red might do that the plan can't answer yet, and the sign it's coming]
ACCEPT: [what no move fixes]
```

### 6. Show the Read, Then Commit

Put the game's result and the sorted lessons to the user as one `confirm` reply: does
Red have anything we missed, and is any Blue move unrealistic for them? Write after
they answer, never in the turn this skill was loaded.

Call `write_section` on `riskNotes`, keeping every existing entry, adding up to 4
entries with `source: "wargame"`: the Red moves the plan can't answer yet, and anything
accepted. `item` is 120 characters or less, in the form "If [Red does X], [what
happens]"; `detail` (120) says the answer or the watch sign; `dependsOn` names the one
party it hangs on, when it does.

```json
{
  "riskNotes": [
    { "item": "If they concede the loudest demand, the coalition splits", "detail": "Agree in advance which concessions count as a win", "source": "wargame", "accepted": false }
  ]
}
```

The lessons that change the plan go to `plan` as a `FOR PLAN` block: each new answer
as a fork on the line it belongs to, with the event, the move and `if.response`.

```
FOR PLAN:
  [line]: if [Red's move, ≤8 words] (response: repress) → [Blue's answer]
```

Call `append_log` with `source: "wargame"`, one note naming the most decisive lesson.
If a write returns `{ ok: false, errors }`, fix the reported fields and retry before
ending the turn.

### 7. Name the Next Step

```
Next: [the one answer the plan most needs, and on which line]

Or:
  - Write the answers into the plan → plan
  - The game says the focus is wrong → strategy
  - A finding is a single weak point to red-team → threat
  - A lesson forces a choice → decide
```
