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

/** A Positioning that reached the Horizon is no longer drawn: it takes no more Trials. */
const belowHorizon = (counts: WinRuleCounts, side: Side) =>
  startedTrials(counts[side]) < DEFAULT_BATTLE_HORIZON;

/** One more finished Trial on one side; none once that side reached the Horizon. */
export function addTrial(counts: WinRuleCounts, side: Side, outcome: Outcome): WinRuleCounts {
  if (!belowHorizon(counts, side)) return counts;
  const trials = counts[side];
  return {
    ...counts,
    [side]:
      outcome === 'success'
        ? { ...trials, successes: trials.successes + 1 }
        : { ...trials, noResults: trials.noResults + 1 },
  };
}

/**
 * P(Challenger better) as two whole percentages that add up to 100: the side ahead is rounded down,
 * never up to a threshold it has not reached, and the other side takes the rest.
 */
function percentages(probability: number): Record<Side, number> {
  if (probability >= 0.5) {
    const challenger = Math.floor(probability * 100);
    return { challenger, champion: 100 - challenger };
  }
  const champion = Math.floor((1 - probability) * 100);
  return { champion, challenger: 100 - champion };
}

/** What the island shows of a Battle, in one language. */
export function describeBattle(counts: WinRuleCounts, locale: Locale): BattleView {
  const options = { locale };
  const rule = evaluateWinRule(counts, DEFAULT_BATTLE_THRESHOLD, DEFAULT_BATTLE_HORIZON);
  let state: IslandState = 'not_yet';
  if (rule.state === 'conclusive') state = 'conclusive';
  else if (rule.state === 'draw' || rule.state === 'not_enough_data') state = 'horizon';

  const percent = percentages(rule.probability);
  const leader: Side = rule.probability >= 0.5 ? 'challenger' : 'champion';
  const leads = (
    leader === 'challenger' ? m.site_battle_leads_challenger : m.site_battle_leads_champion
  )({ percent: percent[leader] }, options);
  /** What each state reads: its badge, and the sentence under the gauge. */
  const texts: Record<IslandState, { label: string; sentence: string }> = {
    not_yet: {
      label: m.site_battle_state_not_yet({}, options),
      sentence: `${leads} ${m.site_battle_to_conclude({ threshold: Math.round(DEFAULT_BATTLE_THRESHOLD * 100) }, options)}`,
    },
    conclusive: {
      label: m.site_battle_state_conclusive({}, options),
      sentence: `${leads} ${m.site_battle_you_close({}, options)}`,
    },
    horizon: {
      label: m.site_battle_state_horizon({}, options),
      sentence: (rule.state === 'not_enough_data'
        ? m.site_battle_not_enough_data
        : m.site_battle_draw)({}, options),
    },
  };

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
      champion: belowHorizon(counts, 'champion'),
      challenger: belowHorizon(counts, 'challenger'),
    },
    minimum,
    championShare: percent.champion,
    text: {
      state: texts[state].label,
      sentence: texts[state].sentence,
      championCounts: champion.counts,
      challengerCounts: challenger.counts,
      championHorizon: champion.horizon,
      challengerHorizon: challenger.horizon,
      championPercent: m.site_battle_percent({ percent: percent.champion }, options),
      challengerPercent: m.site_battle_percent({ percent: percent.challenger }, options),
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
