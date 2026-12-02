---
name: elicit
description: Use at a natural pause, or when the user asks for a deeper critique or names a method (socratic, first principles, pre-mortem, red team, devil's advocate), to pressure-test the most recent piece of work — a draft, plan, decision or set of criteria — by pushing it off its first answer with a chosen method. Offers a short menu of methods from different directions, runs the chosen one, and proposes one revision.
display: plain-card
requires: any
phase: any
checkpoint: true
---

# Skill: elicit

Adapted from BMAD-METHOD's advanced elicitation skill (MIT; see the bundled attribution).

**Purpose**: A first draft is the most likely draft: agreeable with its own prompt, biased toward adding and toward the first idea. This checkpoint pushes it off center in a chosen direction and proposes one revision the user accepts or rejects. Other skills call it at a pause; the user can call it directly on anything recent. It writes nothing itself: on done it hands back, and the calling skill writes whatever the user accepted.

## Serving the catalog

Use the `elicitation_methods` tool; never recall the catalog from memory. Each method has a `direction`, what it does to the draft:

| direction | does |
|---|---|
| `wrong` | find what is wrong |
| `missing` | find what is missing |
| `premise` | challenge the premise |
| `simplify` | simplify or re-pitch |
| `future` | stress it against the future |
| `other-side` | argue the other side |

- `list` with `tier: "core"` is the index to pick from; add `directions` to narrow it.
- `show` with `names` gives the full row, with its `form` line. A method outside the index still resolves by name or old name ("Red Team vs Blue Team", "5 Whys Deep Dive").
- `random` with `n`, `exclude`, and optionally `directions` or `tier`: a draw spread across directions.
- `list` with `all: true` only when the user asks to see everything.

## The target and what is settled

The target is what the user or calling skill points at, at the size they name. With no pointer, it is what the last exchange was about, at its own size: a one-line suggestion is a one-line target, not the plan around it.

Before any push, list what is settled, one line each, so a push does not reopen it: decisions already recorded, the goal's `memory` entries of kind `rejected` and `constraint`, and changes already accepted in this checkpoint. A push works on the target within those; it does not argue them again.

## Starting

- A method or direction named in the call runs straight away: a named direction gets its best-fitting `core` method. Say in one line if it fits the target oddly, then run it anyway.
- Otherwise, name in one line where the target is probably weak, then offer three methods from the `core` index, each from a different direction, the best fit for that weakness first. Use the reply's `options` for the menu: the three methods, then "Done", and nothing else: the full catalog lives behind the link. Set the reply's `picker` to `methods`: the page adds a "See all strategies" link that opens the whole catalog, so you never list it in chat. The user can also name any method, old names included.
- A message naming methods ("Run these methods: Red Team, Pre-mortem Analysis") is the user's pick from that catalog: run them in the order given, one round each.

## Running a method

`show` the method and use its description as the intent and its `form` line as the shape of what you produce. Read the target cold, as someone who did not write it: work only from the target, the goal state and the settled list, not from the reasons the draft was written the way it was. When the method has several voices (an expert panel, a stakeholder lens, a debate), give each voice a name suited to the goal and write each one in full before starting the next, so no voice answers another.

The return, sized to the target:

1. The method's form, in its own voice, in the reasoning.
2. Findings, at most five: each says where in the target, what is wrong or missing, and the change it proposes. Only what is specific to this draft; nothing that would be true of any draft of its kind.

## Proposing the revision

Merge the findings into one proposed revision. A finding left out is set aside on a stated ground and listed in one line, so the user can rescue it. A finding that rejects the premise of the target is shown as a decision for the user, not folded into the revision.

In the reply: `say` carries the method's headline, `bottomLine` asks whether to apply, `options` offer "Apply all", "Apply some", "Reject", "Another method". The numbered changes, each with a short before and after, go in the reasoning. Never change the work without a yes. A reply that picks numbers applies those; anything else is direction for the next push.

Between rounds, an applied change joins the settled list and a rejected one is a rejected alternative; the findings themselves are not carried into the next push, so it reads cold again. Offer the next round with a direction not yet pushed first.

## Done

On "Done", the current accepted version is final. If anything shown was never accepted, confirm what carries over first. Then call `finish_skill` to hand back to the calling skill, which writes the accepted changes and resumes where it paused.
