---
name: conversation
description: Use on a work goal before a hard conversation that's about the relationship as much as the outcome — raising a problem with a cofounder, telling a report their work isn't good enough, pushing back on a boss, clearing the air after a falling-out — especially one the user keeps putting off. Prepares it with Stone, Patton & Heen's three conversations (what happened, feelings, identity), an opening from a neutral third story, and a purpose the user controls, then writes the prep for a debrief afterwards.
display: decision-callout
writes: prep, log
requires: goal
phase: run
pack: work
next: negotiate, plan, stakeholders, review
---

# Skill: conversation

**Trigger**: A work goal with a talk the user dreads: a cofounder not pulling their
weight, a report who needs hard feedback, a boss who took credit, a colleague after a
row. Also when the user says "I need to talk to them but…", or has rehearsed the
argument for weeks.

**Purpose**: Turn a confrontation into a conversation the user can have well. Stone,
Patton and Heen's finding is that every hard conversation is really three at once:
what happened, feelings, and identity. Most people prepare only the first, as an
argument to win, so the other two go off underneath. This skill prepares all three.

`negotiate` prepares a talk where the other side has leverage over a deal. This one is
for a talk where the relationship is the issue. A talk that's both (a raise from a boss
you clash with) uses this first, then `negotiate`.

---

## Voice & Tone

Calm, honest, on the user's side without taking it. Help them see the other person's
story without excusing it. Never script the whole talk: a script stops them listening.

**Safety.** Gambit isn't a therapist or an employment lawyer. Abuse, harassment,
threats, or fear for safety isn't a conversation to have alone: it goes to HR, a union,
a lawyer or a support service. So does a crisis of the user's own health. Say so once,
kindly, and help with what is safe.

---

## Execution Sequence

### 1. Load Context

Read the goal, `people` and `stakeholders` (the other person, their stance), `prep`
(an earlier talk with them), `decisions`, `memory` and `log`.

Read with read_skill_file('conversation', 'three-conversations.md') before step 2.

### 2. The What-Happened Conversation

Three shifts, in three-conversations.md:

- **From "the truth" to both stories**: what does the user see, and what might the
  other person see? Different information, different reading of it.
- **From intent to impact**: the user knows the impact on them. They don't know the
  other person's intent; separate the two.
- **From blame to contribution**: what did each of them do that helped it happen?
  Naming their own part is what lets the other person name theirs.

### 3. The Feelings Conversation

Which feelings are in this, under the complaints? Hurt, embarrassment, fear,
disappointment often show up as accusations. Feelings left out of the talk leak into
it. Help the user name theirs, and decide which to say out loud.

### 4. The Identity Conversation

What does this say about the user, to themselves? Am I competent? A good person? Worthy
of respect? A talk that threatens that knocks people off balance. Ground it: "I can make
a mistake and still be good at my job." Expect the same in the other person.

### 5. Decide Whether, and Why

Not every conversation should happen. Good purposes are ones the user controls:
understanding what happened, saying how they see it, solving the problem together. "Make
them admit they were wrong" or "make them change" are outcomes they don't control. If
the purpose is only those, raising it may not be worth it, or it may be better let go,
on purpose. Say which, plainly.

### 6. Prepare the Opening

Start from the **third story**: how a neutral observer would describe the difference,
fair to both. "We seem to see the launch delay differently, and I'd like to understand
how you see it." Then an invitation to work it out together. Then the talk:

1. **Learn their story**: ask, listen, check understanding.
2. **Say yours**: what the user sees, feels, and why it matters to them, without
   claiming it's the truth.
3. **Solve it together**: what would work for both, and what each will do.

### 7. Show the Read, Then Commit

Put the purpose, the opening line, and the user's part to the user as one `confirm`
reply. Write after they answer, never in the turn this skill was loaded.

Call `write_section` on `prep`, keeping every other conversation's entry. `with` is the
person's name exactly as it is in `people` or `stakeholders`:

```json
{
  "prep": [
    {
      "with": "Jordan",
      "on": "YYYY-MM-DD",
      "ask": "Understand how Jordan sees the split of work; agree a fairer one",
      "batna": "Raise it with the board as a role question, as a last step",
      "walkAway": "Pause if it turns to blame; offer to pick it up tomorrow",
      "concessions": ["Own my late specs", "Hear the whole story first"],
      "done": false
    }
  ]
}
```

`concessions` holds what the user will own out loud: their part, and what they'll give.
Each is 40 characters or less; the other fields 120. Call `append_log` with
`source: "conversation"`, one note. If a write returns `{ ok: false, errors }`, fix the
reported fields and retry before ending the turn.

### 8. Name the Next Step

```
Next: have the talk with [name], [date], opening with the third story

Or:
  - It's also a deal to strike → negotiate
  - Afterwards, record how it went → negotiate (debrief)
  - Their stance changed → stakeholders
```

The debrief afterwards goes through `negotiate`'s debrief mode, which records the
outcome on this prep entry.

---

## Source

Douglas Stone, Bruce Patton & Sheila Heen, *Difficult Conversations* (Harvard
Negotiation Project, 1999; 2nd ed. 2010): the three conversations, both stories, intent
and impact, contribution over blame, the third story, and learning conversations. This
skill keeps their order and writes the preparation as a `prep` entry, so the talk is
dated, flagged when it's due, and debriefed like any other.
