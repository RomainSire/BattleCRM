// The Battle island of the landing (spec landing §4): a Battle the visitor plays with, judged by the
// Win rule of packages/domain, the same as the app's. Pure: the Astro component renders its starting
// view, the island's script renders every view after a gesture.

import {
  BATTLE_MINIMUM_FINISHED,
  BATTLE_MINIMUM_SUCCESSES,
  DEFAULT_BATTLE_HORIZON,
  DEFAULT_BATTLE_THRESHOLD,
  evaluateWinRule,
  finishedTrials,
  startedTrials,
  type WinRuleCounts,
} from '@battlecrm/domain';
import { m } from '@battlecrm/i18n';

import type { Locale } from '../../i18n.ts';

export type Side = 'champion' | 'challenger';
export type Outcome = 'success' | 'noResult';

/** Champion 4 successes out of 11, Challenger 7 out of 12: one Trial away from conclusive. */
export const STARTING_BATTLE: WinRuleCounts = {
  champion: { successes: 4, noResults: 7, inProgress: 0 },
  challenger: { successes: 7, noResults: 5, inProgress: 0 },
};

/** The state the island shows (spec landing §4): too early and in progress read alike. */
export type IslandState = 'not_yet' | 'conclusive' | 'horizon';

export type BattleView = {
  state: IslandState;
  /** A Positioning that reached the Horizon is no longer drawn: it takes no more Trials. */
  canAdd: Record<Side, boolean>;
  minimum: Record<Side | 'successes', boolean>;
  /** P(Champion better), as the gauge shows it: a whole percentage. */
  championShare: number;
  /** Every text of the island, by the name of the element that shows it (`data-field`). */
  text: Record<TextField, string>;
};

export type TextField =
  | 'state'
  | 'sentence'
  | 'championCounts'
  | 'challengerCounts'
  | 'championHorizon'
  | 'challengerHorizon'
  | 'championPercent'
  | 'challengerPercent'
  | 'championMinimum'
  | 'challengerMinimum'
  | 'successesMinimum';

/** One more finished Trial on one side; none once that side reached the Horizon. */
export function addTrial(counts: WinRuleCounts, side: Side, outcome: Outcome): WinRuleCounts {
  if (startedTrials(counts[side]) >= DEFAULT_BATTLE_HORIZON) return counts;
  const trials = counts[side];
  return {
    ...counts,
    [side]:
      outcome === 'success'
        ? { ...trials, successes: trials.successes + 1 }
        : { ...trials, noResults: trials.noResults + 1 },
  };
}

/** A probability as a whole percentage, never rounded up to a threshold it has not reached. */
const percentOf = (probability: number) => Math.floor(probability * 100);

/** What the island shows of a Battle, in one language. */
export function describeBattle(counts: WinRuleCounts, locale: Locale): BattleView {
  const options = { locale };
  const rule = evaluateWinRule(counts, DEFAULT_BATTLE_THRESHOLD, DEFAULT_BATTLE_HORIZON);
  let state: IslandState = 'not_yet';
  if (rule.state === 'conclusive') state = 'conclusive';
  else if (rule.state === 'draw' || rule.state === 'not_enough_data') state = 'horizon';

  const challengerLeads = rule.probability >= 0.5;
  const leads = (challengerLeads ? m.site_battle_leads_challenger : m.site_battle_leads_champion)(
    { percent: percentOf(challengerLeads ? rule.probability : 1 - rule.probability) },
    options,
  );
  const sentence = {
    not_yet: `${leads} ${m.site_battle_to_conclude({ threshold: Math.round(DEFAULT_BATTLE_THRESHOLD * 100) }, options)}`,
    conclusive: `${leads} ${m.site_battle_you_close({}, options)}`,
    horizon: (rule.state === 'not_enough_data'
      ? m.site_battle_not_enough_data
      : m.site_battle_draw)({}, options),
  }[state];

  const minimum = {
    champion: rule.missing.champion === 0,
    challenger: rule.missing.challenger === 0,
    successes: rule.missing.successes === 0,
  };
  const reached = (yes: boolean) =>
    yes ? m.site_battle_reached({}, options) : m.site_battle_not_reached({}, options);
  const side = (name: Side) => ({
    counts: m.site_battle_counts(counts[name], options),
    horizon: m.site_battle_horizon_progress(
      { started: startedTrials(counts[name]), horizon: DEFAULT_BATTLE_HORIZON },
      options,
    ),
    minimum: (name === 'champion'
      ? m.site_battle_minimum_champion
      : m.site_battle_minimum_challenger)(
      {
        finished: finishedTrials(counts[name]),
        minimum: BATTLE_MINIMUM_FINISHED,
        reached: reached(minimum[name]),
      },
      options,
    ),
  });
  const champion = side('champion');
  const challenger = side('challenger');

  return {
    state,
    canAdd: {
      champion: startedTrials(counts.champion) < DEFAULT_BATTLE_HORIZON,
      challenger: startedTrials(counts.challenger) < DEFAULT_BATTLE_HORIZON,
    },
    minimum,
    championShare: percentOf(1 - rule.probability),
    text: {
      state: {
        not_yet: m.site_battle_state_not_yet,
        conclusive: m.site_battle_state_conclusive,
        horizon: m.site_battle_state_horizon,
      }[state]({}, options),
      sentence,
      championCounts: champion.counts,
      challengerCounts: challenger.counts,
      championHorizon: champion.horizon,
      challengerHorizon: challenger.horizon,
      championPercent: m.site_battle_percent({ percent: percentOf(1 - rule.probability) }, options),
      challengerPercent: m.site_battle_percent({ percent: percentOf(rule.probability) }, options),
      championMinimum: champion.minimum,
      challengerMinimum: challenger.minimum,
      successesMinimum: m.site_battle_minimum_successes(
        {
          successes: counts.champion.successes + counts.challenger.successes,
          minimum: BATTLE_MINIMUM_SUCCESSES,
          reached: reached(minimum.successes),
        },
        options,
      ),
    },
  };
}
