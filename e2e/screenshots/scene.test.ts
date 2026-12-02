import { evaluateWinRule, proposedVerdict, type TrialCounts } from '@battlecrm/domain';
import { describe, expect, test } from 'vitest';

import { sceneOf, trialDays, type Outcome, type SceneBattle } from './scene.ts';

const scenes = [sceneOf('fr'), sceneOf('en')];

const countsOf = (outcomes: readonly Outcome[]): TrialCounts => ({
  successes: outcomes.filter((outcome) => outcome === 'success').length,
  noResults: outcomes.filter((outcome) => outcome === 'no_result').length,
  inProgress: outcomes.filter((outcome) => outcome === 'in_progress').length,
});

const ruleOf = (battle: SceneBattle) =>
  evaluateWinRule(
    { champion: countsOf(battle.trials.champion), challenger: countsOf(battle.trials.challenger) },
    battle.threshold,
    battle.horizon,
  );

describe.each(scenes)('the scene in $locale', (scene) => {
  test('every closed Battle is closed on the Verdict its Trials prove: none designated', () => {
    const closed = scene.battles.filter((battle) => battle.closed !== null);
    expect(closed.length).toBeGreaterThanOrEqual(2);
    for (const battle of closed) {
      expect(proposedVerdict(ruleOf(battle))).toBe(battle.closed?.verdict);
    }
  });

  test('the open Battle has its minimum and is not conclusive yet', () => {
    const open = scene.battles.filter((battle) => battle.closed === null);
    expect(open).toHaveLength(1);
    const [battle] = open;
    if (!battle) return;
    expect(ruleOf(battle).state).toBe('in_progress');
    // Its gauge leans one way: a screen worth showing.
    expect(ruleOf(battle).probability).toBeGreaterThan(0.6);
  });

  test('both sides of a Battle have as many Trials: the balanced Assignment serves them exactly', () => {
    for (const battle of scene.battles) {
      expect(battle.trials.champion.length).toBe(battle.trials.challenger.length);
      expect(battle.contacts).toHaveLength(2 * battle.trials.champion.length);
      expect(battle.fates).toHaveLength(
        countsOf([...battle.trials.champion, ...battle.trials.challenger]).successes,
      );
    }
  });

  test("a closed Battle's Trials are sent and answered before it closes, and none in the future", () => {
    for (const battle of scene.battles) {
      const days = trialDays(battle);
      expect(days).toHaveLength(battle.contacts.length);
      for (const { sentDaysAgo, answeredDaysAgo } of days) {
        expect(sentDaysAgo).toBeLessThanOrEqual(battle.openedDaysAgo);
        expect(answeredDaysAgo).toBeLessThan(sentDaysAgo);
        expect(answeredDaysAgo).toBeGreaterThanOrEqual(battle.closed?.daysAgo ?? 1);
      }
    }
  });

  test('every Contact has a name of its own', () => {
    const names = [
      ...scene.battles.flatMap((battle) => battle.contacts.map(({ name }) => name)),
      ...scene.allies.map(({ contact }) => contact.name),
      ...scene.fresh.map(({ name }) => name),
      scene.profile.name,
    ];
    expect(new Set(names).size).toBe(names.length);
  });

  test('no word the page avoids: campaign, prospect, lead, pipeline', () => {
    const words = JSON.stringify(scene);
    expect(words).not.toMatch(/\b(campagnes?|campaigns?|prospects?|leads?|pipelines?)\b/i);
  });
});

test('the French and the English scenes tell the same story', () => {
  const [fr, en] = scenes;
  const shape = (scene: typeof fr) => ({
    battles: scene?.battles.map(({ trials, fates, closed, openedDaysAgo }) => ({
      trials,
      fates,
      verdict: closed?.verdict,
      openedDaysAgo,
    })),
    allies: scene?.allies.map(({ checkIns }) => checkIns),
    fresh: scene?.fresh.length,
  });
  expect(shape(en)).toEqual(shape(fr));
});
