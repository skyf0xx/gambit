# Campaign reference: the dilemma matrix

Read from `campaign` step 3. US joint doctrine calls it presenting an adversary with
multiple simultaneous dilemmas. A dilemma action (Sørensen & Martin; Popović and
CANVAS) gives the target only bad options; a campaign runs several at once.

## The rows

One row per vulnerable requirement from `systemsNotes.cog`. Each row is a sustained
move that puts a choice in front of the target, not a one-day event.

Rank each by where it intervenes (Meadows, *Leverage Points*), weakest first:

| Level | Changes | Example |
|---|---|---|
| `parameter` | a number | a tax rate, a budget line, a fee |
| `feedback` | how fast the system feels its effects | a live tracker of each new levy |
| `information` | who knows what | a public tender list built from records |
| `rules` | what's allowed, and who decides | a court order, a disclosure duty, a pledge slate |
| `goals` | what the system is for | a debt audit that asks whose debt it is |
| `paradigm` | the belief it runs on | "debt must be paid before nurses" stops being obvious |

A campaign of parameter fights is the conventional one. Most rows should sit at
`information` or above.

## Ranking the dilemmas for one requirement

List every candidate first, then score each from 0 to 2 on seven counts (out of 14):

| Count | 0 | 1 | 2 |
|---|---|---|---|
| **Leverage** | `parameter` | `feedback` or `information` | `rules`, `goals` or `paradigm` |
| **Cells that cost** | two or more empty | one empty | every response costs them |
| **Who pays** | the base carries real cost | some cost, crowdfunded | the target carries it |
| **Reach** | no owner yet | one owner | two owners ready |
| **Interlocks** | feeds nothing | feeds one other row | feeds two or more |
| **Cost to run** | heavy: weeks of many people | moderate | light: a few people, records |
| **Sleeper's rung** | only the brave can join | a low-risk rung, but seen or slow | anyone can feed it in minutes, unseen or counted without a name |

The sleeper's rung is the cheapest way someone who agrees but sits out can feed the
row: one switched bank, one request filed through an organization, a small monthly
gift (`ladder` builds these). Many sleepers won't be seen, so a rung no one can see
scores highest. A row nobody can join without risk rests on the brave few.

A dilemma scoring 0 on **who pays** is dropped whatever its total: it fails the
doctrine. Highest total runs first; ties go to the one that survives a ban on
gatherings.

**Stacking**: several dilemmas on one requirement compound, because each answer the
target gives to one weakens its answer to the next. Stack on the requirement the
campaign concentrates on (the Schwerpunkt), not on every requirement at once.

**Reserves**: the rest wait in order. When the target defuses a live dilemma
(concedes cheaply, wins in court, absorbs it in a forum), the next reserve on that
requirement launches. In the plan, each reserve is a fork on the live row: "if they
defuse the document demand → file the criminal complaints".
A line holds one fork per question, so the second reserve waits on the first being
defused, not on the live row: the chain is the order. Each reserve's `detail` keeps
its score and the reason ("9/14: changes the rules, feeds the complaints row").

The scores aren't stored as numbers, and that's deliberate: reach, cost and which
responses still cost the target all change, so a score goes stale. Rescore before a
reserve launches, against the reason in its `detail`, and say what moved.

## The columns

| Response | What the target does |
|---|---|
| **Concede** | Grants the row's demand, or part of it |
| **Ignore** | Waits it out |
| **Repress** | Arrests, bans, abductions, lawsuits, tax audits of organizers |
| **Co-opt** | Offers a seat, a forum, a commission, jobs, a partnership |
| **Smear** | "Foreign-funded", "tribal", "rioters", "a tiny minority" |
| **Change the field** | A crisis, an emergency, a new enemy that pushes everything off the agenda |

Ignore needs no prepared answer: the row keeps running, which is what makes ignoring
cost.

## The cell rule

Every cell costs the target. Write in each cell what that response costs it, or the
prepared answer that makes it cost. An empty cell marks a weak row: change it or drop
it.

The cells to watch are the ones where the target's best move is a forum (co-opt). The
answer is set in advance: take part in public, on stated conditions ("we'll attend when
X is charged"), without pausing any other row.

## Interlocks

Draw which cell feeds which row. Examples:

- Repressing the boycott adds evidence to the accountability row.
- Abductions strengthen the sanctions requests and raise the lenders' governance risk.
- Suing the tender researchers forces disclosure in court.

A cell that feeds another row is a dilemma that pays twice. In the plan, the task on
the fed row waits on the fork with `after`.

## Example: Serbia, after the Novi Sad canopy collapse (2024–25)

In November 2024 the newly renovated canopy of Novi Sad's railway station fell and
killed 16 people. Students blockaded their universities, refused named leaders, and
led with demands anyone could check: publish every document on the reconstruction,
prosecute those who attacked protesters. Lawyers, teachers and farmers joined, and the
prime minister resigned in January 2025; in October 2026 the students' list won the
snap election. The design below is illustrative: it mixes
what the movement did with what the method would add.

The opposing system: a ruling party that holds power through public-sector jobs,
friendly media and prosecutors who don't move against it, tolerated abroad as a source
of stability.

**Ranking one requirement, contract secrecy:**

| Dilemma | Lev | Cells | Pays | Reach | Links | Cost | Rung | Total | |
|---|---|---|---|---|---|---|---|---|---|
| Publish every reconstruction document | 1 | 2 | 2 | 2 | 2 | 2 | 1 | 12 | run |
| An information request for each missing item, to the information commissioner | 2 | 2 | 2 | 1 | 1 | 2 | 2 | 12 | run, stacked |
| A criminal complaint naming each signatory of the works | 2 | 1 | 2 | 1 | 2 | 1 | 0 | 9 | reserve |
| A march on the ministry | 0 | 0 | 1 | 2 | 0 | 0 | 1 | 4 | drop |

The information requests rank level with the demand itself because anyone can file
one in minutes, or have an organization file it with no name on it: a thousand of
them, each answered or refused on record, is the stack.

The first two stack: every partial release the government makes is checked line by
line against the requests. If it releases a curated set and declares the matter
closed, the criminal complaints launch.

**The live rows:**

| Row (hits) | Concede | Ignore | Repress | Co-opt | Smear |
|---|---|---|---|---|---|
| **Every document** (contract secrecy) | The chain of responsibility is on record | Each missing item listed in public, weekly | Arresting students over a document request backfires | An "expert commission": attend on conditions, in public | "Colour revolution" meets 16 names |
| **Lawyers' and private complaints** (pliant prosecutors) | Cases open | Complaints pile up on record | Pressure on lawyers turns the bar against the government | A prosecutor's "review": answer with a date and a named case | Hard against lawyers |
| **Refusals backed by a solidarity fund** (public-sector jobs) | Staff keep their pay and their stand | Schools and courts stay slowed | Pay cuts are covered by the fund, and each cut is published | A pay offer: take it, keep the demands | "Teachers against children" meets parents at the gates |
| **Advertiser boycott** of the friendliest channels, where switching is easy (friendly media) | Advertisers pull out | Revenue keeps falling | Pressuring shoppers looks absurd | The channel offers "balance": a debate slot on our terms | "Censorship" meets a shopping choice |
| **Rule-of-law dossier** under the EU's own accession and funding conditions (tolerance abroad) | Funds wait on reforms | The dossier reaches every member state | Repression adds to the dossier | Brussels invites "dialogue": attend only alongside the dossier | "Foreign agents" meets the EU's own rules |

The document rows carried the most weight: every response the government could make
cost it something, and they need neither leaders nor permission to gather. What no
row moves alone is the party's control of when elections are held. That calls for its
own requirement and its own dilemmas.
