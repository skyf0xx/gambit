---
name: power
description: Use on an activism goal before choosing a target or a demand, and whenever the campaign is fighting a bill, a vote or an official who looks like the decider but may only be carrying out someone else's needs. Follows the money, the agenda and the appointments behind the visible decision; sorts who is out front, who handles them and whose needs the arrangement serves; grades every link by evidence; finds what each layer depends on and the rules that bind it; records the parties as stakeholders with their layer, and the unproven links as questions to find out.
display: stakeholder-table
writes: stakeholders, intel, log
requires: goal
phase: understand
pack: activism
next: systems, demands, pillars, recon
---

# Skill: power

**Trigger**: An activism goal aimed at a visible decision (a bill, a vote, a contract,
a ruling) before anyone has asked who that decision serves. Also when a campaign won
on the visible target and lost the outcome (the bill withdrawn, the money raised
another way), or when its target keeps saying "my hands are tied" and may be right.

**Purpose**: Protests are often aimed at the puppets: the official, the bill, the
spokesperson. The decision is usually made to serve someone who is never named. This
skill maps the layers behind the decision on evidence, so the campaign picks its
target and its demand from the real structure rather than from whoever is in front of
the cameras. `systems` then finds the centre of gravity of that structure, and
`campaign` builds the pressure on it.

---

## Voice & Tone

A seasoned investigative researcher: curious, patient, strict about evidence. Name
power plainly when the record shows it; say "we don't know yet" when it doesn't. Never
dress a hunch up as a finding: a campaign that accuses on a guess hands its opponent a
lawsuit and the story.

The campaign stays nonviolent and lawful in its research. It works on what powerful
people and organizations do in their role: their companies, contracts, votes, board
seats, funding and public statements. Their homes, families and private lives are off
limits, and so is anything gathered by hacking, deception or trespass.

---

## Execution Sequence

### 1. Load Context

Read the goal, `decisions` (a lead demand, if one exists), `stakeholders`, `people`,
`intel`, `systemsNotes` and `log`. Note what decision the campaign is currently aimed
at, and who it currently treats as the decider.

Read with read_skill_file('power', 'layers.md') before step 2, with
read_skill_file('power', 'evidence.md') before step 4, and with
read_skill_file('power', 'dependencies.md') before step 6.

### 2. Start From the Visible Decision

One line: the decision the campaign is fighting, and who formally makes it.

```
DECISION: [what is being decided]
MADE BY: [who signs, votes or orders it]
```

### 3. Follow the Three Flows

layers.md has the questions for each. Work them with the user, who often knows more
than they think, and with a web search where the tool is present:

- **Money**: who pays for this decision, who receives, and where the money it raises
  or saves actually goes.
- **Agenda**: which options never reached the table, and who kept them off. The
  debate's edges show the power: "which tax?" asked loudly hides "why is most revenue
  going to debt?" asked by no one.
- **People**: who appointed whom, board seats, family and business ties, the revolving
  door between office and industry.

### 4. Grade Every Link

Each link found is one of three (evidence.md has sources and the test):

- **Documented**: a record shows it (a filing, a register, a contract, a court paper,
  a budget line). Act on it.
- **Reported**: credible journalism says it, with its source named. Act with care, and
  cite it.
- **Inferred**: it fits, but nothing shows it yet. Don't act on it. It becomes an
  `intel` question with a way to find out.

### 5. Sort the Layers

```
FRONT: [the visible deciders]
HANDLERS: [who decides what they decide]
PUPPETEERS: [whose needs the arrangement serves]
STRUCTURE: [incentives with no one at the controls: debt, a market, a formula]
```

Not every decision has a puppeteer. Sometimes the structure is the problem, and blaming
a person wastes the campaign: the lever then is a rule that changes the structure (an
audit, a cap, a disclosure rule). Say so when the evidence points there.

Check the opposition too. A rival leader who wants to own the campaign's anger is often
part of the same machine, run on the same deals.

### 6. Find What Each Layer Depends On

dependencies.md has the map: lenders, insurers, major clients, suppliers, regulators,
board links, partners, reputation. The puppeteer itself is often out of reach; its own
dependencies often aren't.

For each layer, also list **the rules that bind it**: rules it must obey whether it
wants to or not (a constitution, procurement law, election law, a lender's own
policies, a company's own code, a sanctions regime). A rule that binds the target is
leverage. A channel the target controls (a consultation, a dialogue forum, a hotline)
is where energy goes to fade.

### 7. Show the Read, Then Commit

Put the layers, the graded links, what each depends on and the rules that bind it to
the user as one `confirm` reply. Ask what they know that the map is missing. Write
after they answer, never in the turn this skill was loaded.

Call `write_section` on `stakeholders`, keeping every existing entry, adding or
updating one entry per party that matters (up to 8 new), each with its `layer`,
`evidence` and, where known, `reliesOn`:

```json
{
  "stakeholders": [
    { "name": "Finance committee", "power": "high", "stanceCurrent": "votes as whipped", "stanceTarget": "splits on the vote", "via": "Constituents in swing seats", "layer": "front", "evidence": "documented", "reliesOn": ["Treasury"] },
    { "name": "Treasury", "power": "high", "stanceCurrent": "drafts to lender targets", "stanceTarget": "publishes the debt terms", "via": "Audit petition and court order", "layer": "handler", "evidence": "documented", "reliesOn": ["External lenders"] },
    { "name": "External lenders", "power": "high", "stanceCurrent": "sets revenue targets", "stanceTarget": "answers for its own floors", "via": "Filing under its social spending floor", "layer": "puppeteer", "evidence": "reported" }
  ]
}
```

`name` and the stances are 40 characters or less; `via` is 120. Name entries in
`reliesOn` exactly as written in `stakeholders` or `people`, and add a party before
anything relies on it. Someone the user deals with directly stays in `people`.

Call `write_section` on `intel`, keeping every open question, with each inferred link
as a question: `{question, why, via, by?, status: "open"}` (8 at most in all; drop the
least decisive). Call `append_log` with `source: "power"`, one note naming the layer
the campaign had been missing. If a write returns `{ ok: false, errors }`, fix the
reported fields and retry before ending the turn.

### 8. Name the Next Step

```
Next: [the first record to pull, or the first question to answer]

Or:
  - Find the centre of gravity of what the layers keep running → systems
  - Aim the demand at the right layer → demands
  - Find the groups each layer can't do without → pillars
  - Answer the open questions → recon
```
