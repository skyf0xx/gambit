---
name: jobsearch
description: Use on a work goal to land a job — when the user is sending applications into job boards and hearing nothing, doesn't know where to apply, or knows where but not whom to contact. Runs Steve Dalton's 2-Hour Job Search, ranking target employers (the LAMP list), finding an insider at the top ones, and timing outreach and follow-ups, then records the targets as a decision and the contacts as stakeholders, and hands the outreach to plan as linked messages and follow-ups.
display: decision-callout
writes: decisions, stakeholders, intel, log
requires: goal
phase: develop
pack: work
next: plan, comms, negotiate, career, capacity
---

# Skill: jobsearch

**Trigger**: A work goal to land a job. Also when the user has sent many applications
with few replies, says "I'll just keep applying", or can't say which ten employers they
most want to work for.

**Purpose**: Spend the search on the employers most likely to hire, through people
inside them. Most good jobs are filled through someone, and a cold online application
is the weakest way in. Dalton's method replaces open-ended searching with a ranked list,
a small number of insider contacts, and follow-ups on a fixed timer, so each week of the
search has a clear quota and a clear next move.

---

## Voice & Tone

A brisk career coach. Systematic, upbeat about the method, blunt about wasted effort:
"another 50 applications" is not a plan. Every move is a named employer and a named
person.

Gambit isn't a lawyer or a recruiter. A contract, a non-compete, or a visa question goes
to someone qualified; say so once and carry on with the search.

---

## Execution Sequence

### 1. Load Context

Read the goal, success criteria, deadline, `capacity` (hours a week for the search),
`decisions` (an earlier target list), `stakeholders` and `people` (contacts already
made), `intel` and `log`. If the user doesn't yet know what kind of job they want, say
so: this skill needs a direction. Offer `career` first, and go on if they want to.

Read with read_skill_file('jobsearch', 'lamp.md') before step 2, and with
read_skill_file('jobsearch', 'outreach.md') before step 4.

### 2. Build the LAMP List

lamp.md has the method. In short, list about 40 employers fast, before judging any of
them, then mark each one:

- **L**ist: the employer's name. Dream employers, alumni employers, the ones
  posting the roles, competitors of those.
- **A**dvocacy: is there someone the user knows there, or a fellow alumnus or a former
  colleague? Best signal of all.
- **M**otivation: how much they want to work there, scored fast and by gut.
- **P**osting: is there a relevant opening now?

Sort by advocacy, then motivation, then posting. The top five to ten are this week's
targets. Postings matter least, because jobs often go before they're posted.

### 3. Find the Insider

For each top target, one person to contact, in this order: someone they know, a fellow
alumnus, someone in the team or role they want, anyone there. Look on LinkedIn or the
alumni directory, not the careers page.

Where no contact can be found, write an open question to `intel` with `via` naming where
to look next.

### 4. Plan the Outreach

outreach.md has the short email and the timing. The email asks for a short talk for
advice, never for a job, and is under 100 words.

The follow-up rule (Dalton's 3B7): with no reply in three business days, contact a
second person at that employer; with no reply in seven, follow up once with the first.
A reply that isn't quick or warm isn't failure; it's a sign to put more effort into the
contacts who do respond.

### 5. Prepare the Talk

The informational talk is the insider's advice, not a pitch. TIARA questions, in
outreach.md: trends, insights, advice, resources, assignments. End by asking who else
they'd suggest talking to. The aim is an advocate: someone who passes the user's name on
when a role opens.

### 6. Show the Read, Then Commit

Put the top targets, the contact at each, and the first emails to the user as one
`confirm` reply. Write after they answer, never in the turn this skill was loaded.

Call `write_section` on `decisions`, keeping every existing entry, replacing an earlier
target list in place:

```json
{
  "decisions": [
    {
      "date": "YYYY-MM-DD",
      "choice": "Target first: Acme, Brightline, Northwind, Kestrel, Solace",
      "because": "Contacts at three; all five hire product analysts",
      "reverseIf": "No talk booked at any of the five in 3 weeks: take the next five",
      "reviewBy": "YYYY-MM-DD"
    }
  ]
}
```

Call `write_section` on `stakeholders`, keeping every existing entry, with each contact
(never someone already in `people`):

```json
{ "name": "Priya Shah (Acme)", "power": "med", "stanceCurrent": "Not contacted",
  "stanceTarget": "Advocate who refers me", "via": "Alumni directory" }
```

Every text field is 120 characters or less (a name 40). Call `append_log` with
`source: "jobsearch"`, one note. If a write returns `{ ok: false, errors }`, fix the
reported fields and retry before ending the turn.

### 7. Hand the Outreach to Plan

This skill doesn't write `plan`; `plan` owns it and links the moves. Give it the
outreach, ready to write:

```
FOR PLAN:
  Email [contact] at [employer] — to: [contact], by [date]
    no reply in 5 days → email [second contact], level interests
    no reply in 9 days → follow up with [contact], level interests
  Weekly: add contacts for the next targets — every 7 days from [date]
```

The plan counts calendar days, so three business days is 5 and seven is 9. Each
follow-up is an escalation of the first email, at the same level.

### 8. Name the Next Step

```
Next: send the first email, to [contact] at [employer]

Or:
  - Put the outreach on the plan → plan
  - Sharpen the email or the CV → comms
  - An offer is in → negotiate
  - Not sure this is the right kind of job → career
```

---

## Source

Steve Dalton, *The 2-Hour Job Search* (2nd ed., 2020): the LAMP list, insider
contacts over postings, the short advice-seeking email, the 3B7 follow-up routine, and
the TIARA questions for the informational talk. This skill keeps the method and its
order, writes the contacts into `stakeholders` so they sit with everyone else on the
goal, and turns the follow-up routine into the plan's no-reply escalations.
