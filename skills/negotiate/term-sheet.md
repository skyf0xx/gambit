# Reading a term sheet

**Gambit isn't a lawyer.** This is a way to understand a term sheet and prepare the
conversation about it, not legal advice. A startup lawyer, one who does venture deals
often, reviews any term sheet, SAFE or note before it's signed. Say so once, plainly, and
put that review on the plan before the signing date. What counts as normal changes by
country, by year and by stage. The norms below are the common US venture ones; elsewhere
the instruments differ (the UK's advance subscription agreements and SEIS/EIS rules, for
one), so the lawyer confirms what's standard where the user is.

## The frame: economics and control

Feld and Mendelson's point: almost every clause that matters is about one of two
things.

- **Economics**: who gets how much money when the company is sold, raises again, or
  winds down.
- **Control**: who can decide, or block a decision, from now on.

Go through the document clause by clause. For each, write which of the two it touches,
whether it's standard or off-market, and what to do: accept, trade, or fight.

```
[clause]: economics | control — standard | off-market — accept | trade | fight
```

Everything not on either side (confidentiality, governing law, expenses within reason)
is usually accept, and the lawyer checks it.

## Economics

| Clause | Usually standard | Flag it |
|---|---|---|
| **Valuation** | Pre-money stated; post-money = pre-money + new money | Only post-money given, with the pool hidden inside it |
| **Option pool** | Sized to the hires planned before the next round | A large pool counted in the pre-money: it dilutes only the founders, so the real price is lower than the headline |
| **Liquidation preference** | 1× the money invested, non-participating: investors take their money back *or* convert to their share, whichever is more | More than 1×, or participating (money back *and* their share), uncapped |
| **Anti-dilution** | Broad-based weighted average | Full ratchet: a later lower price reprices all their shares to it |
| **Dividends** | Non-cumulative, only if declared | Cumulative: they build up and are owed at a sale |
| **Founder vesting** | Four years, one-year cliff, credit for time already served; faster vesting if the company is sold *and* the founder is let go (double trigger) | Restarting from zero, with no credit for the time already worked |
| **Pay-to-play** | Investors who don't join later rounds lose some rights | Rarely a problem for founders |
| **Redemption** | None | Investors can demand their money back after a date |

**Check the waterfall.** For the preference terms, work three sales: a great one, a
middling one, and one near the total raised. A clause that seems harmless at a great
sale can leave the founders with nothing at the middling one. That middling case is the
one to negotiate over.

## Control

| Clause | Usually standard | Flag it |
|---|---|---|
| **Board** | At seed: founders hold the majority (for example two founders, one investor) | Investors control the board this early |
| **Protective provisions** | Investors can veto a short list: new senior shares, selling the company, changing their rights | A long list that reaches day-to-day running: budgets, hiring, debt of any size |
| **Drag-along** | A sale backed by the board and a majority of holders binds the rest | Triggered by investors alone |
| **Information rights** | Regular accounts to larger investors | Rarely a problem |
| **Pro-rata rights** | The right to keep their share in the next round | Super pro-rata (more than their share) |
| **No-shop** | 30–60 days of exclusivity once signed | Longer, or no end date |

## SAFEs and convertible notes

At the earliest stage most founders don't see a priced term sheet. They see a SAFE or a
note, which turns into shares at the next priced round.

- **Valuation cap**: the most the investment converts at. A low cap is a low price.
- **Discount**: a cut on the next round's price, commonly 10–20%. With a cap too, they
  get whichever is better for them.
- **Post-money vs pre-money SAFE**: on a post-money SAFE (the current Y Combinator
  standard), the cap includes all the SAFE money, so each new SAFE dilutes the founders,
  not the earlier SAFE holders. Add up every SAFE signed: together they can sell more
  of the company than anyone meant to.
- **MFN**: if a later SAFE gets better terms, this one gets them too. Standard on an
  uncapped SAFE.
- **Notes only**: interest, and a maturity date. Ask what happens at maturity with no
  round: can they demand repayment? That's a control term disguised as a date.

## Into the prep

The read turns into negotiate's own steps:

- **Must-haves and the walk-away** (steps 2 and 9): the off-market clauses the user
  won't sign, for example "Walk if the preference is participating".
- **Concessions** (step 6): standard clauses the user can give a little on in return for
  what they care about. The common trade is economics against control: a lower price for
  keeping the board, or a bigger pool in return for a higher pre-money.
- **BATNA** (step 3): another term sheet, or the runway to keep going without this money,
  from `capacity`. With no other offer and short runway, the user's leverage is low; say
  so, and spend it on the one or two clauses that matter most.
- **Their side** (step 4): what the investor needs to justify the deal to their partners
  or fund. Many asks are their fund's habit, not this deal.

Clauses the user doesn't understand yet, or needs the lawyer or the investor to explain,
are open questions for `recon`, its `via` naming who answers.

## Source

Brad Feld & Jason Mendelson, *Venture Deals* (4th ed., 2019): the term sheet read
clause by clause, with economics and control as the two things that matter, and what
is standard against what is off-market. The SAFE terms follow Y Combinator's post-money
SAFE (2018). This file keeps the frame and the clause list in Gambit's words, and turns
the read into `negotiate`'s prep rather than a separate skill, as the roadmap's Series A
example sets out.
