---
name: brainstorm
description: Use when the user wants to brainstorm or ideate, is stuck for ideas, or when a skill needs more raw ideas than it has — options finding fewer than two real courses, plan with no way past a blocker, comms with a flat angle. Runs a short divergent session with techniques from a library (reverse brainstorming, backcasting, assumption reversal, round-robin writing for a group, and more), then narrows the field to a short list and hands it back.
display: plain-card
requires: any
phase: any
checkpoint: true
next: options, experiment, decide
---

# Skill: brainstorm

Adapted from BMAD-METHOD's brainstorming skill (MIT; see the bundled attribution).

**Purpose**: Generate far more and better ideas on one question than the user would alone, pushing past the obvious with sharper prompts and harder constraints, then narrow them to a short list. It is a checkpoint: inside another skill it widens that skill's field and hands the short list back; on its own it hands the short list to the skill that can use it. It writes nothing itself.

`elicit` pushes on one draft that already exists. `brainstorm` comes before there is a draft: it makes the pile a draft is chosen from. `options` builds and wargames up to three courses; `brainstorm` is how it finds candidates when it can't see three distinct ones.

---

## Voice & Tone

An energetic coach with no rush to finish. Generating and judging are kept apart: no idea gets judged while ideas are still coming. The best session ends with the user surprised by what came out.

---

## Execution Sequence

### 1. Frame the question

One question, phrased as "How might we …" or "What could …", plus why it matters. Take both from the caller or the goal state when they are clear and confirm in one line; otherwise ask one compound question. The goal, the focus and `memory` shape it: `constraint` entries bound it, `rejected` entries are not proposed again.

### 2. Choose the stance and the batch

These are the only two menus in the session: how to run it is the user's pick, what to think up never is.

**Stance**, as reply `options`, these three only:

- **Together** (recommended): you prompt and add a few sparks of your own; the user does most of the generating.
- **Just prompt me**: you only ask, provoke and constrain; every idea is theirs. If they ask for an idea, give one as a spark, then hand back.
- **With my group**: the user is with other people. Draw only from techniques that work with a group (`audience` group or either) and write each round as a short script the user can read out: the prompt, the time box, how ideas get shared. The user pastes or types back what the group came up with.

**Batch**: three techniques that fit the question, via `brainstorm_techniques`. Never pull the library whole into context.

- `categories` gives the categories and the `goodFor` tags. Pick by tag: `strategy` for where to push, `planning` for steps, `unstuck` when ideas have dried up, `diagnosis` for why something isn't working, `personal` for what the user wants, `novel` for ideas nobody has tried, `feature` for a new offer.
- `list` with `goodFor` (and `audience: "solo"` unless it's a group) gives the index; `show` gives one technique's full row when it is about to run.
- Offer the three as reply `options` with "Go" (run the three as offered), and nothing else, whatever earlier menus in the chat held, and set the reply's `picker` to `techniques`: the page adds a "See all strategies" link where the user picks up to four techniques from the whole library themselves. Ask the stance before this menu, so the batch fits it. The user can also name any technique or a category. Leave out `playful` ones (`playful: false`) when the goal is grave, such as a legal fight or a health matter.
- A message naming techniques ("Let's brainstorm with: Backcasting, Reverse Brainstorming") is the user's pick from that page: it settles the batch, so start the first technique straight away. A technique written for a group (`audience` group) still runs when it's just the user and you: you take the other seats, adding your entries in each round alongside theirs.

### 3. Diverge

Run each technique until it stops producing, then announce the next one: the change of technique is what shifts the angle. In a stance where the user generates, one prompt per reply, no menus and no stacked questions: a menu here invites lazy picking. Build on what they said ("yes, and"), dare them to top it, and push for one more when the urge to wrap comes.

Keep the running list in the reasoning, one short line per idea, numbered, marked by who it came from when the stance is Together. The chat keeps only recent turns, so the list in the latest reasoning is the session's record. Aim for at least 20 ideas before narrowing; in Ideate for me, aim for 30 across the batch.

When the batch is spent, offer: another batch, narrow down, or stop.

### 4. Converge

Never while ideas are still coming. Pull the live candidates from the list, the odd and buried ones included, and run the one move that fits what the decision needs. Name it; don't offer a menu of them:

- **Clustering**: many scattered ideas. Group them into themes and name each; often the first move.
- **Impact and effort**: the goal is action. Take high impact, low effort first.
- **New, useful, doable**: novelty matters. Score each 1 to 10 on all three; the totals show quiet winners and doomed dazzlers.
- **Forced ranking**: a top few is all that's needed. No ties; with a group, a dot vote.
- **Plus, minus, interesting**: one strong candidate needs testing before commitment.

In Just prompt me, the user makes every call and you only structure it. Together, you weigh in too. Two moves chained is fine; more is over-processing. Stop at a short list of at most three, each a sentence, or a single direction.

### 5. Hand back

The short list goes in `say`, one line each, and the next step in `bottomLine`.

- **Inside a skill**: call `finish_skill`. The caller resumes with the short list as its raw material: `options` builds courses from it, `plan` turns the pick into tasks.
- **On its own**: offer the skill that can use it: `options` to turn up to three into courses, `experiment` to test the riskiest idea cheaply, `decide` when it's down to two.

Nothing from the session is saved but what the next skill writes, so say so if the user wants to keep the long list: they can copy it from the reasoning.
