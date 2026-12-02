BattleCRM compares the two Positionings of a Battle the Bayesian way: the success rate of each is unknown, described by a beta distribution (uniform prior) that its Successes and No results update. From them, the Win rule computes exactly the probability that the Challenger is better than the Champion.

- **Confidence threshold**: the Battle is conclusive when that probability reaches 85%, or falls to 15% if the Champion is the better one. The threshold is chosen when the Battle opens (80, 85, 90 or 95%), then frozen.
- **Minimum**: no Verdict is proposed before 10 finished Trials per Positioning and 5 successes in all. This minimum cannot be changed.
- **Horizon**: by default, at most 25 Trials started (canceled ones aside) per Positioning, set when the Battle opens. Reached without a winner, it ends the Battle in a draw, or in not enough data with fewer than 3 successes in all.

The possible Verdicts: Challenger wins (it becomes the Champion), Title defended, Draw, Not enough data or Abandoned. Unless the Challenger wins, the Champion keeps its title. You can also declare a winner the rule does not point to: the Verdict is then marked Designated in the Champion history.

Why not a classic statistical test? With 10 to 25 Trials per Positioning, it would almost never conclude. In return, between two Positionings that are really equivalent, the rule names a winner in about 20 to 30% of cases: being wrong costs little, and the title is back in play at the next Battle.

The full reasoning is in [ADR 0001](https://github.com/RomainSire/BattleCRM/blob/main/docs/adr/0001-regle-de-victoire-bayesienne-sans-verrou.md), on GitHub (in French).
