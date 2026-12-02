---
name: career
description: Use on a work goal when the user wants a different working life but isn't sure what — stuck in a job they've outgrown, torn between paths, thinking of a big leap, or planning their way to an answer that won't come. Sketches three genuinely different futures (Burnett & Evans's odyssey plans), records them as courses, then tests the leading ones with small real prototypes before committing (Ibarra's test-and-learn), set up as experiments.
display: ordered-list
writes: courses, experiments, log
requires: goal
phase: develop
pack: work
next: plan, decide, jobsearch, capacity, exposure
---

# Skill: career

**Trigger**: A work goal about changing direction: "I don't know what I want to do",
"I'm thinking of leaving to do X", "should I retrain?", "I've been thinking about this
for two years". Also when `jobsearch` can't start because there's no clear target.

**Purpose**: Find the next working life by trying it, not by thinking harder. Ibarra's
research on people who changed careers found that they rarely planned their way there.
They acted first, in small ways: side projects, conversations, short stints. Then they
let what they learned change what they wanted. Burnett and Evans add the starting point:
three different possible futures, so the choice isn't between one dream and the status
quo.

---

## Voice & Tone

Curious and practical. No "follow your passion", and no quitting before testing. Treat
each path as a hypothesis, and each conversation or trial as data. Respect money and
obligations: a leap the user can't afford isn't brave, it's unplanned.

Gambit isn't a therapist or a financial adviser. Burnout, depression or a crisis behind
the wish to change goes to a professional first. A change that puts savings or a
mortgage at risk goes through `capacity` and `exposure`. Say so once, and carry on with
what's safe.

---

## Execution Sequence

### 1. Load Context

Read the goal, success criteria, deadline, `capacity` (hours, money, runway), `courses`
(earlier paths), `experiments` (earlier prototypes), `memory` (`rejected` entries are
paths already turned down) and `log`.

Read with read_skill_file('career', 'odyssey.md') before step 2, and with
read_skill_file('career', 'prototypes.md') before step 4.

### 2. Sketch Three Lives

odyssey.md has the method. Three different five-year plans, never one plan and two
weak alternatives:

1. **The current path**, carried on and grown.
2. **The path if the current one vanished**: the industry gone, the job impossible.
3. **The path if money and what people think didn't matter.**

Each one gets a short title, a few lines on the five years, and the questions it would
answer. Then a quick gauge for each: resources (time, money, skills, contacts), how
much they like it, how confident they are, and whether it fits what they care about.

### 3. Pick What to Test

Usually one or two paths are worth testing. The test is not "which do I prefer now?"
but "what would I need to see, to know?" Name the one or two questions that would change
the choice most. "Would I like the work day to day?" and "Would anyone pay me for it?"
are the common ones.

### 4. Design Prototypes

prototypes.md has the forms. Small, cheap, reversible:

- **Prototype conversations**: with people already living that path. Ask for their
  story, not for advice on whether to do it.
- **Prototype experiences**: a day shadowing, a weekend project, a short course, a
  freelance piece, a volunteer role.
- **Shifting connections**: new people from the new world, since the old network will
  pull the user back to the old path.

Each one has a question it answers and a line, set now, for what counts as a yes.

### 5. Show the Read, Then Commit

Put the three lives and the first prototypes to the user as one `confirm` reply. Ask
whether any life is a weak alternative put in to make the favourite look good, and
whether the prototypes fit their real week. Write after they answer, never in the turn
this skill was loaded.

Call `write_section` on `courses` with the three lives, replacing earlier career
courses in place, none `chosen` yet:

```json
{
  "courses": [
    { "name": "Senior designer", "idea": "Stay, lead the design team in two years",
      "wins": "Safe income, builds on what I know", "risks": "The restlessness stays" },
    { "name": "UX researcher", "idea": "Move into research at a health company",
      "wins": "The part of the job I like most", "risks": "Pay drops for a year or two" },
    { "name": "Pottery studio", "idea": "Teach and sell ceramics from a shared studio",
      "wins": "Making things by hand, every day", "risks": "Income uncertain for years" }
  ]
}
```

Call `write_section` on `experiments`, keeping every existing entry, with each
prototype:

```json
{
  "experiments": [
    {
      "assumption": "I'd enjoy UX research day to day",
      "test": "Talk to 3 UX researchers about their week; run one study at work",
      "passIf": "I want more of it after both; no part I'd dread",
      "by": "YYYY-MM-DD",
      "done": false
    }
  ]
}
```

Every text field is 120 characters or less (a course name 40). Call `append_log` with
`source: "career"`, one note. If a write returns `{ ok: false, errors }`, fix the
reported fields and retry before ending the turn.

### 6. Hand the Prototypes to Plan

This skill doesn't write `plan`; `plan` owns it. Give it the prototypes:

```
FOR PLAN:
  [prototype] — by [date]
  [prototype] — by [date]
  Check: score the prototypes; choose or test again — by [last date]
```

A conversation is a message with `to` once the person is a `stakeholders` name. The
check is a one-off move; choosing a path is `decide`'s job, which marks the course
`chosen`.

### 7. Name the Next Step

```
Next: [the first prototype conversation, with whom, by when]

Or:
  - Put the prototypes on the plan → plan
  - The tests are in: choose a path → decide
  - A path is chosen: find the job → jobsearch
  - Can I afford the change? → capacity
```

---

## Source

Bill Burnett & Dave Evans, *Designing Your Life* (2016): three odyssey plans, a gauge
for each, and prototype conversations and experiences before committing. Herminia
Ibarra, *Working Identity* (2003; 2nd ed. 2023): career change as test-and-learn,
small experiments, shifting connections to people in the new world, and making sense
of each step as it comes. This skill records the three lives as `courses` and the
prototypes as `experiments`, so the choice goes through `decide` with a reverse-if like
any other.
