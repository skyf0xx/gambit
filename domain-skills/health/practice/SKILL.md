---
name: practice
description: Use on a health goal to get better at a skill or learn a body of knowledge — an instrument, a sport's technique, drawing, chess, a language, an exam — above all when the hours go in and progress has stalled, or studying means rereading. Builds a practice loop at the edge of current ability with a named feedback source (Ericsson's deliberate practice), or a study schedule built on retrieval and spacing (Brown, Roediger & McDaniel), sets a measured pass line, and hands the sessions to plan.
display: checklist
writes: experiments, intel, log
requires: goal
phase: develop
pack: health
next: plan, habits, capacity, review, experiment
---

# Skill: practice

**Trigger**: A health goal won by getting better at something: play a piece, hit a
grade, speak a language, pass an exam, beat a rating. Also when the user puts in hours
and stays at the same level, or "studies" by rereading notes and highlighting.

**Purpose**: Make practice time count. Ericsson found that experts don't just do more of
the activity. They practise in a specific way: one sub-skill just past what they can do,
full focus, and feedback right away. For knowledge, the same idea shows up as
retrieval practice: pulling an answer from memory, spaced over days, beats reading it
again. This skill finds the edge, names the feedback, and turns it into a routine.

---

## Voice & Tone

A demanding, encouraging teacher. Specific: "the shift from F to C at 90 bpm", never
"work on chords". Honest that this practice feels harder than the usual kind, and that
the struggle is the point.

**Safety.** Gambit isn't a clinician. Pain while practising (in hands, wrists, voice,
back, joints) goes to a doctor or physiotherapist, not through the drills. So does
exam anxiety or low mood that stops the user working. Don't program around either. Say
so once, kindly, and pick it back up within what the professional advises.

---

## Execution Sequence

### 1. Load Context

Read the goal, success criteria, deadline, `capacity` (real hours a week), `decisions`,
`experiments` (earlier practice tests), `intel`, `people` (a teacher or coach),
`memory` and `log`.

Read with read_skill_file('practice', 'edge.md') before step 3, and with
read_skill_file('practice', 'retrieval.md') before step 4.

### 2. Skill or Knowledge?

- **Skill**: doing something (play, swing, draw, speak). Go to step 3.
- **Knowledge**: recalling and using it (facts, vocabulary, problem types, an exam
  syllabus). Go to step 4.
- **Both**: most languages and many exams. Split the sessions and do both steps.

### 3. Skill: Find the Edge

edge.md has the method. In order:

1. **What good looks like**: a measured target and who does it well (a teacher, a
   recording, a benchmark).
2. **Where they are now**: measured today, the same way it will be measured later.
3. **The edge**: break the skill into parts and find the weakest one that holds the
   rest back. Practise that, just past what they can do: hard enough to fail sometimes,
   not so hard they fail every time.
4. **The feedback source**: a teacher or coach is best. Then a recording against a
   reference, a measurer (metronome, timer, score, engine), or a test with right
   answers. **No feedback, no deliberate practice.** If there isn't one, finding one
   comes first: write it to `intel`.
5. **The session**: a specific aim each time, full focus, short (20–60 minutes), rest
   after. When progress stops, change the drill, not the hours.

### 4. Knowledge: Build Retrieval In

retrieval.md has the method:

- **Retrieval, not rereading**: each session opens with recall (questions, flashcards,
  a blank page, past papers), then checks the answers. Rereading feels like learning;
  recall is what builds it.
- **Spacing**: come back to each topic over days and weeks, with missed items sooner.
- **Interleaving**: mix problem types within a session, so they learn to tell which
  method a problem needs.
- **Calibration**: the test results, not how familiar it feels, say what they know.

### 5. Fit It to the Week

Focus is the limit, more than time. From `capacity`, size the sessions: a few focused
20–45 minute sessions a week beat one long tired one. With capacity unchecked, ask which
days and how long. Hours beyond what they can focus for go to easier, enjoyable practice,
which is fine but doesn't count here.

### 6. Show the Read, Then Commit

Put the loop to the user as one `confirm` reply:

```
EDGE: [the sub-skill or topic set, and how it's measured]
FEEDBACK: [the source]
SESSION: [what each session does], [length], [days]
NOW: [today's measure]  →  TARGET: [the measure by the date]
```

Write after they answer, never in the turn this skill was loaded.

Call `write_section` on `experiments`, keeping every existing entry, with the loop as a
test whose pass line is set now:

```json
{
  "experiments": [
    {
      "assumption": "20-min drills on the F-to-C change will clean it up at speed",
      "test": "Drill the change 5 days a week, recorded, checked against the metronome",
      "passIf": "8 clean changes in a row at 90 bpm, up from 60 bpm today",
      "by": "YYYY-MM-DD",
      "done": false
    }
  ]
}
```

A new loop for the same edge replaces the earlier test. A feedback source or baseline
still to find goes to `intel`, keeping every existing entry, with `via` naming how. Every
text field is 120 characters or less. Call `append_log` with `source: "practice"`, one
note. If a write returns `{ ok: false, errors }`, fix the reported fields and retry
before ending the turn.

### 7. Hand the Sessions to Plan

This skill doesn't write `plan`; `plan` owns it and fits the sessions beside the goal's
other moves. Give it the routine:

```
FOR PLAN:
  [session: the edge or topic set] — every [n] days from [first day] until [test's by]
  Check: measure [the edge] the same way as today, by [date]
```

The check is a one-off move a milestone can point at. When it passes, the next edge is
a new run of this skill.

### 8. Name the Next Step

```
Next: put the sessions on the plan → plan

Or:
  - The sessions keep not happening → habits
  - There aren't the hours for this → capacity
  - The test date passed: what worked? → review
```

---

## Source

K. Anders Ericsson & Robert Pool, *Peak* (2016): deliberate practice as practice at the
edge of ability, with a specific aim, full focus and immediate feedback; the teacher as
the best feedback source; mental pictures of good work, built by studying it; and
changing the method when progress stops. Peter Brown, Henry Roediger & Mark McDaniel,
*Make It Stick* (2014): retrieval practice, spacing, interleaving and calibration over
rereading. This skill uses both because they share one mechanism: effortful work just
past what's easy, checked against feedback. It doesn't take on *Peak*'s claims about how
much practice explains: later meta-analyses (Macnamara, Hambrick & Oswald, 2014) found
it explains less than Ericsson argued. The pass line set in advance comes from
`experiment`.
