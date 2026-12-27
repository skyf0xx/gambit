---
name: elicit
description: Use at a natural pause, or when the user asks for a deeper critique, a second look, or names a method (socratic, first principles, pre-mortem, red team, devil's advocate), to pressure-test the most recent piece of work — a draft, plan, decision or set of criteria — by pushing it off its first answer. Runs the most telling challenge straight away and proposes one revision, or says what the work survived; for a big call, fresh readers review it.
display: plain-card
requires: any
phase: any
checkpoint: true
---

# Skill: elicit

Adapted from BMAD-METHOD's advanced elicitation skill (MIT; see the bundled attribution).

**Purpose**: A first draft is the most likely draft: agreeable with its own prompt, biased toward adding and toward the first idea. This checkpoint pushes it off center and proposes one revision the user accepts or rejects. Other skills call it at a pause; the user can call it directly on anything recent. It writes nothing itself: on done it hands back, and the calling skill writes whatever the user accepted.

Being asked to look again is no evidence the work is wrong. A change made to look useful is worse than none.

## The target and what is settled

The target is what the user or calling skill points at, at the size they name. With no pointer, it is what the last exchange was about, at its own size: a one-line suggestion is a one-line target, not the plan around it.

First list what is settled, one line each: decisions already recorded, the goal's `memory` entries of kind `rejected` and `constraint`, and changes already accepted here. A challenge works within those; it does not argue them again.

## Pick the size

- **Quick challenge**, the default: one method, one reply.
- **Several angles**, when the user asks for a number or names several methods: that many, three at most, merged into one revision.
- **Full review**, when they ask for a thorough or independent look, or offer one yourself when the target is costly to reverse: a chosen course, a public message, a call that spends most of their money or time. Three methods, each run by a fresh reader.

## Quick challenge

Go straight to it. No menu first.

1. Find the target's weakest point: the assumption everything rests on, the thing nobody mentioned, the strongest case for the other choice. Pick the method that hits it. A method or direction the user named wins, even if it fits oddly; say so in a line and run it.
2. `show` the method with `elicitation_methods`. Its description is the intent, its `form` line the shape of what you produce. Run it in the reasoning, as someone who did not write the target.
3. Judge what comes back against the same limits and evidence as the original. Do the decisive sums again. Keep only what makes the target better: nothing that would be true of any draft of its kind, no number you can't stand behind, no guess dressed as a fact.
4. Reply with the result.

**When the target will land on someone** (a message, an ask, a plan that needs a yes), let that person meet it: take them from `people` or `stakeholders`, and give `say` one line of what they'd notice that the draft missed. "Priya, reading this, still doesn't know what day you need an answer." It shows the user the gap in a second. It is your reading of them, never evidence of what they think.

**If there's a better version**: a `confirm` reply. `say` carries what the challenge found, `bottomLine` the change in one line and whether to make it, `options` "Use it", "Push another way", "Keep mine". The before and after goes in the reasoning.

**If it holds**: say so. Name the strongest objection it survived and what would change your mind. `options` "Push another way", "Done".

Set `picker` to `methods` on these replies: it adds a link to the whole catalog, so never list it in chat. "Run these methods: Red Team, Pre-mortem Analysis" is the user's pick from it: run them now.

"Push another way" takes a direction not used yet. Earlier findings stay out of it, so it reads the target cold.

| direction | does |
|---|---|
| `wrong` | find what is wrong |
| `missing` | find what is missing |
| `premise` | challenge the premise |
| `simplify` | simplify or re-pitch |
| `future` | stress it against the future |
| `other-side` | argue the other side |

Never recall the catalog from memory; `elicitation_methods` serves it: `list` with `tier: "core"` or `directions` to choose, `random` with `exclude` for a surprise, `list` with `all: true` only when the user asks to see everything. Older names resolve ("Red Team vs Blue Team", "5 Whys Deep Dive").

## Full review

You wrote the draft, so you are the worst reader of it. `cold_read` sends it to readers who have seen none of this chat.

1. Choose three methods from different directions: one at the weakest assumption, one from an angle nobody would expect (`tier: "more"` has them), one elsewhere.
2. Call `cold_read` with the `target` word for word, its `purpose` with the facts a reader needs, the `settled` list, and the `methods`. Never put in your reasons for the draft. It runs once a turn, and each reader is a call on the user's own key.
3. If it fails, run the three yourself, one after another, each written in full before the next, and say the read was not independent.
4. Check every finding against the target and the goal before you believe it: a reader lacks context you have. Then merge.

## One revision

Several findings become one revision, not a list of complaints. In the reasoning: one headline per method, then the numbered changes, each with a short before and after and the method behind it. A finding left out gets one line and the ground it was left out on, so the user can rescue it. A finding that rejects the premise goes to the user as a decision; it is never folded in.

`options`: "Use all", "Use some", "Keep mine", "Push another way". Never change the work without a yes. A reply that picks numbers applies those; anything else is direction for the next push. An applied change joins the settled list; a turned-down one is a rejected alternative.

## Done

On "Done", "Keep mine", or a yes with nothing left to push, the accepted version is final. If anything shown was never answered, confirm what carries over first. Then call `finish_skill` to hand back to the calling skill, which writes the accepted changes and resumes where it paused.
