// The Battle island of the landing (spec landing §4): a Battle the visitor plays with, judged by the
// Win rule of packages/domain, the same as the app's, and worded with the app's own messages. Pure:
// the Astro component renders its starting view, the island's script renders every view after a gesture.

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
  /** Where the gauge's mark stands: P(Challenger better), in percent, from the left. */
  position: number;
  /** Every text of the island, by the name of the element that shows it (`data-field`). */
  text: Record<TextField, string>;
};

export type TextField =
  | 'state'
  | 'sentence'
  | 'bannerTitle'
  | 'banner'
  | 'championProgress'
  | 'challengerProgress'
  | 'successesProgress';

/** The width of each end zone of the gauge, in percent: the threshold's side of either Positioning. */
export const GAUGE_ZONE = Math.round((1 - DEFAULT_BATTLE_THRESHOLD) * 100);

/** The two Positionings of the island, by their labels: the same as in the screenshots. */
export const sidesOf = (locale: Locale): Record<Side, string> => ({
  champion: m.site_battle_champion_label({}, { locale }),
  challenger: m.site_battle_challenger_label({}, { locale }),
});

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

/** A probability as a whole percentage, never rounded up to the threshold it has not reached. */
const percentOf = (probability: number) => Math.floor(probability * 100);

/** What the island shows of a Battle, in one language: the app's Progress tab, word for word. */
export function describeBattle(counts: WinRuleCounts, locale: Locale): BattleView {
  const options = { locale };
  const sides = sidesOf(locale);
  const rule = evaluateWinRule(counts, DEFAULT_BATTLE_THRESHOLD, DEFAULT_BATTLE_HORIZON);
  const threshold = Math.round(DEFAULT_BATTLE_THRESHOLD * 100);
  const challengerLeads = rule.probability >= 0.5;
  const leader = challengerLeads ? sides.challenger : sides.champion;
  const other = challengerLeads ? sides.champion : sides.challenger;
  const percent = percentOf(challengerLeads ? rule.probability : 1 - rule.probability);

  /** Each state: its label (announced), the sentence of the Battle, and its banner, if any. */
  const states: Record<IslandState, { label: string; sentence: string; banner: [string, string] }> =
    {
      not_yet: {
        label: m.site_battle_state_not_yet({}, options),
        sentence: m.win_rule_in_progress({ leader, other, percent, threshold }, options),
        banner: ['', ''],
      },
      conclusive: {
        label: m.site_battle_state_conclusive({}, options),
        sentence: m.win_rule_conclusive({ winner: leader, loser: other, percent }, options),
        banner: [
          m.battle_banner_conclusive_title({}, options),
          `${m.battle_banner_conclusive({ winner: leader }, options)} ${m.site_battle_you_close({}, options)}`,
        ],
      },
      horizon: {
        label: m.site_battle_state_horizon({}, options),
        sentence: (rule.state === 'not_enough_data' ? m.win_rule_not_enough_data : m.win_rule_draw)(
          { champion: sides.champion },
          options,
        ),
        banner: [m.battle_banner_horizon_title({}, options), m.battle_banner_horizon({}, options)],
      },
    };
  let state: IslandState = 'not_yet';
  if (rule.state === 'conclusive') state = 'conclusive';
  else if (rule.state === 'draw' || rule.state === 'not_enough_data') state = 'horizon';
  const shown = states[state];

  const progress = (side: Side) =>
    m.battle_progress_side(
      {
        positioning: sides[side],
        finished: finishedTrials(counts[side]),
        minimum: BATTLE_MINIMUM_FINISHED,
        started: startedTrials(counts[side]),
        horizon: DEFAULT_BATTLE_HORIZON,
      },
      options,
    );

  return {
    state,
    canAdd: {
      champion: belowHorizon(counts, 'champion'),
      challenger: belowHorizon(counts, 'challenger'),
    },
    minimum: {
      champion: rule.missing.champion === 0,
      challenger: rule.missing.challenger === 0,
      successes: rule.missing.successes === 0,
    },
    position: rule.probability * 100,
    text: {
      state: shown.label,
      sentence: shown.sentence,
      bannerTitle: shown.banner[0],
      banner: shown.banner[1],
      championProgress: progress('champion'),
      challengerProgress: progress('challenger'),
      successesProgress: m.battle_progress_successes(
        {
          successes: counts.champion.successes + counts.challenger.successes,
          minimum: BATTLE_MINIMUM_SUCCESSES,
        },
        options,
      ),
    },
  };
}
