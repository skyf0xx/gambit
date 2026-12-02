# Progression by training age

Training works by stress, recovery, then adaptation: a session disturbs the body, rest
lets it recover, and it comes back a little stronger. The program's job is to apply the
next stress once adaptation has happened, and not before. Training age is how long that
cycle takes for this person, so it sets the rule.

## Telling them apart

Ask for the last four weeks of numbers, not a self-description.

| Signs | Training age |
|---|---|
| New to it, or back after months off. Weights or paces still climb session to session | Novice |
| Session-to-session gains have stopped, though weekly ones still come. Usually after 3–9 months of steady novice progress | Intermediate |
| Weekly gains have stopped. Progress shows over a month or more. Years of steady training, near their limits | Advanced |

Most people with a health goal are novices, or intermediates who never used up their
novice gains. Don't hand anyone an advanced plan because they've trained for years
without one.

## Novice: progress every session

- Few exercises, done often: a full-body session three times a week, every other day.
  For strength, a squat, a press, a pull from the floor, and their partners.
- Same sets and reps each time (3×5 is the classic for strength). Add a small load
  every session all the reps were made: lower-body lifts more, upper-body less.
- **Stall**: the same weight missed on three sessions in a row. Check sleep, food and
  missed sessions first, since those cause most early stalls. Then drop the weight about
  10% and climb again. After two or three resets on a lift, that lift is ready for the
  intermediate rule.
- Pain, as opposed to effort, is not a stall. It goes to a professional (see the skill's
  safety rule).

## Intermediate: progress every week

- The week is the unit. One session drives the stress (heavier, or more volume), others
  are lighter, so recovery happens inside the week.
- Common shapes: heavy, light and medium days; or a volume day early in the week and an
  intensity day late, where a new best is the aim.
- Add load or a set to the driving session each week.
- **Stall**: two weeks with no gain on the driving session. First a lighter week
  (deload), then go on. If it stalls again, change the variable (reps, sets or
  exercise), or move to blocks.
- From here, weekly volume per muscle is a real lever; see volume.md.

## Advanced: progress across a block

- A block of 4–6 weeks: volume or intensity builds week by week, and a lighter week
  closes it. Blocks may aim at different things in turn (building volume, then peaking
  for a test or event).
- Progress is judged block to block, against a test at the end.
- Rare for a Gambit user. Check the numbers before agreeing someone is here.

## Endurance: time and distance as the load

The same logic, with the load counted as time or distance a week (or a key session's
pace) instead of kilograms. This is Gambit's extension of the training-age model, not
the authors' own rule.

- Novice: add a little each week (a few minutes to the long run, one more interval),
  keeping most of the running easy enough to talk through.
- Every third or fourth week is lighter.
- Stall or warning signs: resting tiredness that lasts, a pace that falls week on week,
  or a niggle that doesn't clear in a few days. Drop a week's load, and anything that
  hurts goes to a professional.
- A race date sets the block's end: build, then taper down in the last week or two.

## The stall rule in the decision

The decision's `reverseIf` is the stall rule, written as something observable: "same
weight missed 3 sessions in a row", "no gain on the heavy day for 2 weeks", "long-run
pace slower 3 weeks running". When it trips, the program changes by its own rule, and
`review` or this skill can be run again.
