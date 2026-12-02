# Roadmap: Domain Skill Packs

Gambit's core skills are domain-agnostic: `strategy`, `plan`, `threat`, and
`negotiate` treat a Series A raise and a park-cleanup identically. Both are
served adequately, neither expertly. Domain packs add depth — curated,
attributed bodies of expert knowledge, loaded only when the active goal's
shape calls for them — without diluting the core.

How a pack is built and checked (its folder, `PACK.md`, the contract
test, the routing check) is in AGENTS.md. This file is what to build next
and the bar it has to meet.

## Inclusion bar

Three tests, in order. Failing any one is disqualifying. The bar exists to
block the obvious failure mode: laundering blog-post consensus into an
authoritative-looking `SKILL.md`, which is worse than no skill, since the
user can't tell the difference and the agent states it with Clausewitz's
confidence.

**Named source.** Name the person and the work — "April Dunford, *Obviously
Awesome*, 2019," not "the consensus among growth marketers." This is
already the bar the core meets: `premortem` is Gary Klein's prospective
hindsight; `negotiate` is Fisher & Ury's BATNA/ZOPA; `forecast` is Tetlock's
calibration work; `systems`/`strategy`/`plan`/`threat` are Clausewitz, JP
5-0, and Boyd; `experiment` is Ries via Blank.

**Executable, beyond vocabulary.** Fame isn't sufficient — many celebrated
frameworks are taxonomies that label a situation without saying what to do
next. Porter's Five Forces, the BCG matrix, and most of Blue Ocean fail
this: no question sequence, no ordering, no stopping condition. Christensen's
Jobs to Be Done passes — a real interview protocol with rules for which
questions invalidate a response.

**Produces a decision or a state change.** Every Gambit skill writes a
goal key or leaves a committed next step. If a framework's output is
"the user understands their situation better," that's `brief`, not a new
skill.

## Sourcing

One rule, conditioned on license status:

- **Licensed to redistribute** (public domain, Creative Commons, MIT/Apache
  as with BMAD, or explicit rightsholder permission): vendor verbatim —
  full text, pinned version, attribution file, exactly the BMAD pattern.
- **Not licensed** (true of nearly every book a candidate draws on):
  implement the method natively, in Gambit's own voice, citing the source.
  Methods aren't copyrightable, text is — Gambit implements Dunford's
  ten-step positioning sequence as a native `SKILL.md` the same way
  `negotiate` implements BATNA without reproducing *Getting to Yes*.

A domain skill that adapts one named method closely (the business pack)
carries a `## Source` section naming the work and what changed. A pack
drawn from a whole field of practice (activism) carries the practice
itself in reference files instead: the bar is that an expert would
recognise every step, not that each one is footnoted.

## Key ownership

No new goal schema key per pack — fifteen packs would mean fifteen
keys, most null on any given goal. A pack skill owns no key. It writes
into keys the core already has (`decisions`, `intel`, `experiments`,
`courses`, `stakeholders`, `riskNotes`, `log`), keeping the other entries,
and hands anything that belongs in the plan, a routine included, to
`plan`, which owns it.

## Composition vs. new skills

Most named domain problems decompose into existing core skills plus one or
two genuinely new pieces, rather than becoming a monolithic new skill.
"Get to Series A" is `stakeholders` (cap table, who the partners answer to)
plus `negotiate` (the terms conversation) plus `forecast` (runway and
milestone predictions) plus a Venture Deals reference for clause-level
reading — a documented sequence through the core, not a fifth new skill.
Every candidate gets checked against this before being built as a
standalone skill: build new only where the core has nothing.

Candidates that read as domain-specific but aren't go in the core
instead, as Rumelt, Meadows, *Noise*, Duke, *The Mom Test* and Goldratt
already have.

## Candidates

Built packs (business, activism, health, work) are in AGENTS.md. No
candidate is listed yet; a new one is checked against the bar,
composition, and sizing above before it's added here.

## Sizing a pack

A pack of three strong skills beats fifteen adequate ones — the inclusion
bar exists to keep the count down. Below some threshold, the gating
machinery isn't worth it: a domain that only yields two skills passing all
three tests ships as loose skills, not a pack.

## Next

No pack is chosen yet. Each new skill or pack adds its openings to the
routing check.
