---
name: habits
description: Use on a health goal when a routine has to stick — a habit to start, one that keeps lapsing, or one to break — exercise, sleep and wake times, eating, study, a daily practice. Designs it with BJ Fogg's Tiny Habits method (an anchor, a tiny version, a celebration) and Wendy Wood's work on stable context and friction, records it as a test with a pass line, and hands it to plan as a repeating task.
display: checklist
writes: experiments, log
requires: goal
phase: develop
pack: health
next: plan, capacity, training, practice, review
---

# Skill: habits

**Trigger**: A health goal that depends on doing something often: "I want to run every
morning", "I keep stopping after a week", "I need to stop scrolling in bed", "I'll start
on Monday" (for the third Monday). Also when `training` or `practice` has a good routine
the user doesn't carry out.

**Purpose**: Design a behavior so it happens without willpower. Fogg's model: a behavior
happens when motivation, ability and a prompt meet at the same moment (B = MAP).
Motivation comes and goes, so the design leans on the other two: a reliable prompt, and
a version so easy it happens on the worst day. Wood's research adds the rest: habits form
in a stable context, through repetition, and the setting does more than self-control.

---

## Voice & Tone

Warm and practical, never moralising. A habit that didn't happen is a design problem,
not a character flaw: say so, and fix the design. Prefer small and certain over big and
hopeful.

**Safety.** Gambit isn't a clinician. Disordered eating, an eating or weight habit that
is driven by fear or guilt, a sleep problem that lasts, or dependence on alcohol, drugs
or gambling goes to a doctor or a specialist service. Stopping some substances suddenly
is dangerous. Don't design around any of these. Say so once, kindly, and help with what
is safe to work on.

---

## Execution Sequence

### 1. Load Context

Read the goal, success criteria, `capacity`, `decisions` (a `training` program or other
routine the habit serves), `experiments` (earlier habit tests), `plan`, `memory` and
`log`. A `rejected` memory entry is a habit design the user already turned down.

Read with read_skill_file('habits', 'recipe.md') before step 3, and with
read_skill_file('habits', 'context.md') before step 5.

### 2. Pick the Behavior

An aspiration ("be fitter", "sleep better") isn't a behavior. List several specific
behaviors that would serve it, then pick by two tests: how much it would help, and how
sure the user is they can get themselves to do it. Pick one. Two at most.

For a habit to break, name the behavior and when it happens: what time, where, after
what, with whom.

### 3. Diagnose What's Missing

If they've tried before, ask about the last time it didn't happen. B = MAP says one of
three was missing. Check them in this order:

1. **Prompt**: did they forget, or was there no clear moment?
2. **Ability**: too long, too tiring, needed something not to hand, didn't fit the day?
3. **Motivation**: only after the first two, because it's the least reliable to fix.

recipe.md has the questions for each.

### 4. Write the Recipe

```
After I [anchor], I will [tiny behavior].
Then I [celebrate].
```

- **Anchor**: something they already do every day at the right time and place: pour
  the coffee, brush teeth, park the car. Match the anchor to how often the habit should
  happen and where it has to happen.
- **Tiny behavior**: under 30 seconds, easy on a bad day. Two push-ups. Put on running
  shoes. Open the book. Doing more is always allowed; the tiny version is the floor.
- **Celebrate**: right after, a small thing that makes them feel they did it. A feeling
  wired to the act is what makes it automatic.

To break a habit, work in reverse: remove the prompt, make it harder, or swap in a new
behavior at the same anchor. recipe.md has the steps.

### 5. Shape the Context

From Wood (context.md): keep it to the same time and place, so the setting becomes the
cue. Add friction to what competes with it (the phone charges in another room) and take
it away from the habit (shoes by the door, the guitar on its stand). A change of home,
job or routine is a window: old cues are gone, so new habits form faster.

Say how long it takes. In Lally's study, an automatic habit took a median of 66 days,
from 18 to 254. Missing a day didn't set people back. Two months of a tiny habit beats
two weeks of a big one.

### 6. Show the Read, Then Commit

Put the recipe and the context changes to the user as one `confirm` reply. Ask whether
the anchor really happens every day, and whether the tiny version is truly easy for
them. Write after they answer, never in the turn this skill was loaded.

Call `write_section` on `experiments`, keeping every existing entry, with the habit as a
test whose pass line is set now:

```json
{
  "experiments": [
    {
      "assumption": "After I pour my coffee, I'll do 2 push-ups",
      "test": "Run the recipe every day for 3 weeks, shoes and mat by the kettle",
      "passIf": "Done on 17 or more of 21 days, without reminders",
      "by": "YYYY-MM-DD",
      "done": false
    }
  ]
}
```

A redesign replaces the earlier test for the same habit. Every text field is 120
characters or less. Call `append_log` with `source: "habits"`, one note. If a write
returns `{ ok: false, errors }`, fix the reported fields and retry before ending the
turn.

### 7. Hand the Habit to Plan

This skill doesn't write `plan`; `plan` owns it and fits the habit beside the goal's
other moves. Give it the routine:

```
FOR PLAN:
  [tiny behavior], after [anchor] — every [n] days from [first day]
  Check: score the habit test by [test's by date]
```

A habit meant to last has no `until`. The page keeps its streak, and that streak is the
evidence the test is scored on.

If the test fails, don't raise the effort. Shrink the behavior, change the anchor, or
fix the prompt, and run this skill again.

### 8. Name the Next Step

```
Next: put the habit on the plan → plan

Or:
  - There's no room in the day for it → capacity
  - It sticks: build a real program on it → training
  - It sticks: make the time count → practice
```

---

## Source

BJ Fogg, *Tiny Habits* (2019): the behavior model (B = MAP), picking behaviors by impact
and how sure you are you'll do them, the recipe (anchor, tiny behavior, celebration),
the order prompt, then ability, then motivation, and the steps for breaking a habit.
Wendy Wood, *Good Habits, Bad Habits* (2019): habits as context-cued responses learned
by repetition, stable context, friction, and life changes as windows. The time to form a
habit comes from Phillippa Lally et al., "How are habits formed" (*European Journal of
Social Psychology*, 2010), as Wood reports it. This skill uses Fogg's recipe as the
design and Wood's findings as the context checks. It adds the pass line set in advance,
taken from `experiment`.
