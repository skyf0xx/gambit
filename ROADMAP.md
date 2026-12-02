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
- **Not licensed** (true of nearly every book on the candidate list below):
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
keys, most null on any given goal. Domain skills follow the `premortem`/
`review` pattern instead: own no key, append findings to an existing one
(`systemsNotes`, `riskNotes`, `plan.nextActions`, or `log`), tagged with the
originating skill. A skill that genuinely needs durable structured state of
its own (a pricing skill persisting a willingness-to-pay curve) is the one
case this pattern doesn't cover cleanly, and gets resolved when a skill
like that is actually specified, not before.

## Composition vs. new skills

Most named domain problems decompose into existing core skills plus one or
two genuinely new pieces, rather than becoming a monolithic new skill.
"Get to Series A" is `stakeholders` (cap table, who the partners answer to)
plus `negotiate` (the terms conversation) plus `forecast` (runway and
milestone predictions) plus a Venture Deals reference for clause-level
reading — a documented sequence through the core, not a fifth new skill.
Every candidate below gets checked against this before being built as a
standalone skill: build new only where the core has nothing.

Candidates that read as domain-specific but aren't go in the core
instead, as Rumelt, Meadows, *Noise*, Duke, *The Mom Test* and Goldratt
already have.

## Candidate domains

Built so far: the business pack (`positioning`, `pricing`,
`distribution`), the activism pack, and the health pack (`training`,
`habits`, `practice`).

### Business: build and sell

| Skill | Source | Mechanism | Output |
|---|---|---|---|
| Jobs to be done | Clayton Christensen, *Competing Against Luck* | Interview protocol reconstructing the moment of switching | The job the product is hired for |
| Fundraising terms | Feld & Mendelson, *Venture Deals* | Clause-by-clause; economics-vs-control as the analytical frame | Term sheet read, clauses that matter flagged |
| Operating cadence | Andy Grove, *High Output Management* | Managerial output-per-hour math, forecasting cadence, task-relevant maturity | An operating rhythm sized to the team |

These wait on demand.

### Organizations and people

| Skill | Source | Mechanism | Output |
|---|---|---|---|
| Hiring | Geoff Smart & Randy Street, *Who* | Scorecard first, then a fixed four-interview sequence | A hire/no-hire call, scorecard as evidence |
| Difficult conversations | Stone, Patton & Heen (Harvard Negotiation Project) | Three-conversation decomposition: what happened, feelings, identity | A prepared conversation, not a script |
| Important conversations | Patterson et al. | Safety diagnosis; when to step out of content and rebuild safety | A conversation plan with re-entry conditions |
| Team dysfunction | Patrick Lencioni | Five-layer model, each layer prerequisite to the next | Diagnosis of which layer is actually broken |

### Health, performance, and the personal

Built as the `health` pack: training design, habit formation, and
deliberate practice with learning folded in (a skill goal gets Ericsson, a
knowledge goal gets *Make It Stick*: one mechanism, effortful work at the
edge, checked against feedback). Sleep stays out: *Why We Sleep* is
contested on accuracy, and the rigorous executable method, CBT-I, is a
clinical treatment with contraindications. What's safe to do about sleep
(a fixed wake time, a wind-down anchor) is a habit design, which `habits`
covers.

| Skill | Source | Mechanism | Output |
|---|---|---|---|
| Training design | Rippetoe & Kilgore, *Practical Programming*; Israetel's volume-landmark work | Progression models keyed to training age; MEV/MAV/MRV landmarks | A program built on a progression rule, not a fixed workout list |
| Sleep and recovery | Matthew Walker, *Why We Sleep*; Czeisler's circadian work | Circadian and sleep-pressure model | A schedule change with a stated mechanism |
| Habit formation | BJ Fogg, *Tiny Habits*; Wendy Wood, *Good Habits Bad Habits* | Behavior = Motivation × Ability × Prompt; context-stability research | A habit design with an anchor and a scaled-down behavior |
| Deliberate practice | Anders Ericsson, *Peak* | Practice at the edge of ability with immediate feedback | A practice loop with a feedback source |
| Learning | Brown, Roediger & McDaniel, *Make It Stick* | Retrieval practice, spacing, interleaving over rereading | A study schedule with retrieval built in |

### Writing, argument, and public work

Depth under `comms`, which already frames outward messages — not a
duplicate of it.

| Skill | Source | Mechanism | Output |
|---|---|---|---|
| Argument structure | Toulmin model; Minto's Pyramid Principle | Claim, grounds, warrant; answer first, then support | A restructured argument |
| Prose quality | Williams, *Style: Toward Clarity and Grace* | Characters as subjects, actions as verbs; specific diagnosis of unclear sentences | Revised prose with the diagnosis stated |
| Explanation | Feynman technique; Chip & Dan Heath, *Made to Stick* | Teach-it-back; the six SUCCESs properties as a checklist | An explanation tested against a naive reader |

### Civic, legal, and organizing

| Skill | Source | Mechanism | Output |
|---|---|---|---|
| Commons governance | Elinor Ostrom's eight design principles | Diagnostic against the eight principles | Which principle the arrangement violates |

### Money

Feeds `capacity`, which already asks about money in operator terms, rather
than replacing it.

| Skill | Source | Mechanism | Output |
|---|---|---|---|
| Personal financial runway | Bogleheads/Bernstein on allocation; the safe-withdrawal literature | Runway math and allocation by time horizon | A runway figure `capacity` consumes |
| Expected value under ruin | Taleb on ergodicity and ruin; Kelly criterion | Distinguishes EV-positive bets from survivable ones | A sizing decision, or a refusal |

## Sizing a pack

A pack of three strong skills beats fifteen adequate ones — the inclusion
bar exists to keep the count down. Below some threshold, the gating
machinery isn't worth it: a domain that only yields two skills passing all
three tests ships as loose skills, not a pack.

## Next

The health pack is built. The next pack isn't chosen yet. Each new pack
adds its openings to the routing check.
