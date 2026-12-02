---
name: training
description: Use on a health goal that needs a training program — strength, muscle, a race, general fitness — or when the current one has stalled or was never a program, just workouts. Sets the user's training age, picks the progression rule that fits it (Rippetoe & Kilgore), sizes weekly volume between Israetel's landmarks, records the program and its stall rule as a decision, and hands the sessions to plan as repeating tasks.
display: decision-callout
writes: decisions, intel, log
requires: goal
phase: develop
pack: health
next: plan, capacity, habits, review, experiment
---

# Skill: training

**Trigger**: A health goal with a physical target: a lift, a race, more muscle, being
fit for a trip or a job. Also when the user trains often and nothing moves, or says
"I just do whatever workout I feel like".

**Purpose**: Turn training into a program: the same sessions repeated, with a rule for
what changes next time. Progress comes from stress followed by recovery. How much stress
a person needs, and how long they take to recover from it, depends on their training
age. So the program follows from it. A list of workouts with no progression rule is
exercise, not training.

---

## Voice & Tone

A good coach: plain and numerate. Say "add 2.5 kg next session", never "push harder".
Say when a number is a starting guess to adjust.

**Safety.** Gambit isn't a clinician. Pain, injury, a medical condition, pregnancy, or a
doctor's limit goes to a doctor or physiotherapist first. So does disordered eating:
restricting food, or training to make up for eating. Don't program around any of these.
Say so once, kindly, and pick the work back up within the limits the professional sets.

---

## Execution Sequence

### 1. Load Context

Read the goal, success criteria, deadline, `capacity` (hours, days a week, equipment),
`decisions` (an earlier program), `experiments`, `memory` and `log`.

Ask in one line whether anything hurts, or a doctor has limited what they do. If so,
apply the safety rule above before going on.

Read with read_skill_file('training', 'progression.md') before step 3, and with
read_skill_file('training', 'volume.md') before step 4.

### 2. Set Training Age

Training age is how fast the body adapts, not years in the gym:

- **Novice**: recovers from one session by the next. Can add load every session.
- **Intermediate**: a session no longer moves them. A week of work does.
- **Advanced**: needs a block of weeks to drive and show progress.

Ask what they do now and their numbers over the last four weeks: weights, times,
distances. Someone coming back after a long break is a novice again for a while,
and moves up fast.

### 3. Pick the Progression Rule

progression.md has the rule for each training age, and how to read a stall. Write the
rule as one line the user can follow without thinking:

- Novice: "Squat 3×5. Add 2.5 kg every session you make all the reps."
- Intermediate: "One heavy, one light day a week. Add to the heavy day weekly."
- Advanced: a block of 4–6 weeks that builds up, then a lighter week.

Set the **stall rule** now: what counts as a stall, and what happens then (reset the
weight, deload, or move to the next training age's rule).

For running or other endurance work, the load is time or distance. The rule follows the
same logic; progression.md says how.

### 4. Size the Volume

From intermediate on, volume (hard sets a muscle gets each week) is the main lever.
volume.md has Israetel's landmarks: maintenance, minimum effective (MEV), the range that
gives most (MAV), and the most the person can recover from (MRV). Start a block near
MEV, add a set or two a week, and deload before MRV. A novice skips this: load is their
lever, and a little volume is enough.

### 5. Fit It to the Week

Sessions per week come from `capacity`, not from an ideal. Three sessions a week that
happen beat five that don't. With capacity unchecked, ask which days and how long. Name
the equipment each session needs.

### 6. Show the Read, Then Commit

Put the program to the user as one `confirm` reply:

```
TRAINING AGE: [novice / intermediate / advanced, and why]
RULE: [the progression in one line]
SESSIONS: [name: exercises, sets × reps] on [days]
VOLUME: [sets per muscle a week, rising to …] (intermediate on)
STALL RULE: [what counts, what happens]
BLOCK: [start] to [end]; then [test or deload]
```

Write after they answer, never in the turn this skill was loaded.

Call `write_section` on `decisions`, keeping every existing entry, replacing an earlier
training program in place:

```json
{
  "decisions": [
    {
      "date": "YYYY-MM-DD",
      "choice": "3 full-body sessions a week; add 2.5 kg a session on squat, press, deadlift",
      "because": "Novice: still adds weight session to session",
      "reverseIf": "Same weight missed 3 sessions in a row: drop 10%, climb again",
      "reviewBy": "YYYY-MM-DD"
    }
  ]
}
```

`reviewBy` is the block's last day. A number the program needs and nobody knows yet (a
current 5-rep max, a 5 km time) goes to `intel`, keeping every existing entry, with
`via` naming how to find it ("test it in the first session").

Every text field is 120 characters or less. Call `append_log` with `source: "training"`,
one note on what was set. If a write returns `{ ok: false, errors }`, fix the reported
fields and retry before ending the turn.

### 7. Hand the Sessions to Plan

This skill doesn't write `plan`; `plan` owns it, and fits the routine to the rest of the
goal. Give it the routine, ready to write:

```
FOR PLAN:
  [session] — every [n] days from [first day] until [block end]
  [session] — every [n] days from [first day] until [block end]
  Check: [one test at the end, e.g. "Test 5-rep max on squat"] by [date]
```

A fixed weekday is `every: 7` from that day: three set days a week is three tasks. If
the days move around, one task with `every: 2` will do. The check is a one-off move a
milestone can point at.

### 8. Name the Next Step

```
Next: put the sessions on the plan → plan

Or:
  - The week can't hold this many sessions → capacity
  - Showing up is the problem, not the program → habits
  - The block ended: what worked? → review
```

---

## Source

Mark Rippetoe & Lon Kilgore, *Practical Programming for Strength Training* (2006; later
editions with Andy Baker): stress, recovery and adaptation, and progression keyed to
training age (novice, intermediate, advanced). Mike Israetel, James Hoffmann, Melissa
Davis & Jared Feather, *Scientific Principles of Hypertrophy Training* (Renaissance
Periodization, 2021): the volume landmarks (MV, MEV, MAV, MRV) and blocks that add
volume and end in a deload. This skill keeps the progression logic and the landmarks,
not the books' exercise lists. It applies the training-age logic to endurance work by
treating time or distance as the load, which is its own extension, not the authors'.
