---
name: hiring
description: Use on a work goal to hire someone — a first employee, a cofounder-level hire, a contractor who'll be around for months — or when a past hire went wrong and the user wants a better way. Runs Smart & Street's A Method for Hiring from the book Who, a scorecard of outcomes first, sourcing through people, then a fixed sequence of four interviews, and records the role and then the hire/no-hire call as a decision with the scorecard as its evidence.
display: decision-callout
writes: decisions, log
requires: goal
phase: develop
pack: work
next: plan, negotiate, conversation, capacity
---

# Skill: hiring

**Trigger**: A work goal that needs another person on the team: a first hire, a key
role, a long-term contractor. Also when the user says "I'll know the right person when I
meet them", or a hire made on a good feeling didn't work out.

**Purpose**: Hire against outcomes, not impressions. Smart and Street's finding is that
most hiring mistakes start before any interview: nobody wrote down what the person must
achieve. Their method fixes that, then makes the interviews collect evidence about past
behavior against that list, which is the best guide to future behavior.

---

## Voice & Tone

A seasoned recruiter: methodical, unsentimental about charm, warm toward candidates.
"Seems great" is not evidence; "doubled sales at their last two jobs" is.

Gambit isn't an employment lawyer. Never ask about age, family plans, health, religion,
or anything else the law protects; interview only on the scorecard. Contracts, pay rules,
and the right to work go to a lawyer or a local employment adviser. Say so once.

---

## Execution Sequence

### 1. Load Context

Read the goal, success criteria, `capacity` (money and hours: can they afford the role
and the time to hire well?), `decisions` (an earlier scorecard or hire), `people`,
`stakeholders` and `log`.

Read with read_skill_file('hiring', 'scorecard.md') before step 2, and with
read_skill_file('hiring', 'interviews.md') before step 4.

### 2. Write the Scorecard

scorecard.md has the method. Before any job ad:

- **Mission**: one or two plain sentences on why the role exists.
- **Outcomes**: three to eight results the person must achieve, measurable, with
  dates. "Close £200k of new business in year one", not "drive sales".
- **Competencies**: the few behaviors that will get those outcomes, plus the user's
  own culture fit, said concretely.

If the user can't name the outcomes, they may not need the hire yet. Say so.

### 3. Source Through People

The best candidates come through referrals. Ask the user's network one question: "Who
are the most talented [role] people you know?" Ask people who'd know: past colleagues,
advisers, customers, other founders. Keep a running list of names before a role opens,
not after. Ads and recruiters come after referrals.

### 4. Run the Four Interviews

interviews.md has the questions. In order, each one cutting the list:

1. **Screening** (30 minutes, by phone or video): career goals, strengths, weaknesses,
   and how their last bosses would rate them. Cuts most candidates.
2. **The Who interview** (a few hours): through each job in order, what they were hired
   to do, what they achieved, what went wrong, who they worked with, why they left.
3. **Focused interviews**: one per outcome or competency, on what they've done that
   matches it.
4. **References**: people from the Who interview, chosen by the user, arranged by the
   candidate.

Rate each candidate against each scorecard line after each step, before talking to
anyone else about them.

### 5. Sell

A good candidate is choosing too. Smart and Street's five Fs: fit (with the mission),
family (what the move means at home), freedom (to make decisions), fortune (pay and
upside), fun (the people and the work). Find which matter most to this person, and
address them.

### 6. Show the Read, Then Commit

First, put the scorecard to the user as one `confirm` reply, and write after they
answer, never in the turn this skill was loaded. Call `write_section` on `decisions`,
keeping every existing entry, with the role as an open decision:

```json
{
  "decisions": [
    {
      "date": "YYYY-MM-DD",
      "status": "open",
      "question": "Hire a sales lead to close £200k of new business in year one?",
      "reviewBy": "YYYY-MM-DD"
    }
  ]
}
```

After the interviews, the call replaces that entry in place:

```json
{
  "date": "YYYY-MM-DD",
  "status": "decided",
  "question": "Hire a sales lead to close £200k of new business in year one?",
  "choice": "Hire Sam Ortiz",
  "because": "Hit all five outcomes before; references rate them 9 out of 10",
  "reverseIf": "Under £50k closed by the end of month six",
  "reviewBy": "YYYY-MM-DD"
}
```

Every text field is 120 characters or less. Call `append_log` with `source: "hiring"`,
one note. If a write returns `{ ok: false, errors }`, fix the reported fields and retry
before ending the turn.

### 7. Hand the Steps to Plan

This skill doesn't write `plan`; `plan` owns it. Give it the hiring steps:

```
FOR PLAN:
  Ask [n] people for their most talented [role] — by [date]
  Screening calls — by [date]
  Who interviews with the shortlist — by [date]
  Reference calls — by [date]
  Check: decide hire or no hire — by [date]
```

Each step waits on the one before (`after`).

### 8. Name the Next Step

```
Next: [ask the first person for the names of the most talented people they know]

Or:
  - Put the hiring steps on the plan → plan
  - An offer to agree with the candidate → negotiate
  - A hire isn't working out: a hard talk to prepare → conversation
  - Can we afford the role? → capacity
```

---

## Source

Geoff Smart & Randy Street, *Who: The A Method for Hiring* (2008): the scorecard
(mission, outcomes, competencies), sourcing through referrals, the four interviews
(screening, the chronological Who interview, focused, references), and selling with the
five Fs. This skill keeps their order and questions, and records the role and the call
as one `decisions` entry, so the hire carries a reverse-if tied to the scorecard's
outcomes.
