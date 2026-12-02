import { describe, expect, test } from 'vitest';

import { addTrial, describeBattle, STARTING_BATTLE } from './battle-island.ts';

describe('the Battle island', () => {
  test('starts on a Battle already in progress, not yet conclusive', () => {
    const view = describeBattle(STARTING_BATTLE, 'fr');

    expect(view.state).toBe('not_yet');
    expect(view.text.state).toBe('Pas encore concluante');
    expect(view.text.championCounts).toBe('Succès : 4 · Sans suite : 7');
    expect(view.text.challengerCounts).toBe('Succès : 7 · Sans suite : 5');
    expect(view.text.championPercent).toBe('16 %');
    expect(view.text.challengerPercent).toBe('84 %');
    expect(view.text.sentence).toBe(
      'Le Challenger a 84 % de chances de faire mieux que le Champion. Il en faut 85 % pour conclure.',
    );
    expect(view.minimum).toEqual({ champion: true, challenger: true, successes: true });
    expect(view.text.championMinimum).toBe('11 sur 10 Essais terminés pour le Champion : atteint');
    expect(view.text.successesMinimum).toBe('11 sur 5 succès au total : atteint');
    expect(view.text.championHorizon).toBe('Essais : 11 sur 25 (Horizon)');
  });

  test('one more success for the Challenger makes it conclusive: the User closes it', () => {
    const view = describeBattle(addTrial(STARTING_BATTLE, 'challenger', 'success'), 'fr');

    expect(view.state).toBe('conclusive');
    expect(view.text.state).toBe('Concluante : tu peux clôturer');
    expect(view.text.challengerCounts).toBe('Succès : 8 · Sans suite : 5');
    expect(view.text.sentence).toBe(
      "Le Challenger a 88 % de chances de faire mieux que le Champion. C'est toi qui décides de clôturer la Battle.",
    );
  });

  test('the Champion can take the lead back', () => {
    let counts = STARTING_BATTLE;
    for (let index = 0; index < 8; index += 1) counts = addTrial(counts, 'champion', 'success');
    const view = describeBattle(counts, 'fr');

    expect(view.state).toBe('not_yet');
    expect(view.text.sentence).toMatch(/^Le Champion a \d+ % de chances de faire mieux/);
  });

  test('both sides at the Horizon with no winner: a draw, and no more Trials', () => {
    let counts = STARTING_BATTLE;
    // Champion 12 out of 25, Challenger 12 out of 25.
    for (let index = 0; index < 8; index += 1) counts = addTrial(counts, 'champion', 'success');
    for (let index = 0; index < 6; index += 1) counts = addTrial(counts, 'champion', 'noResult');
    for (let index = 0; index < 5; index += 1) counts = addTrial(counts, 'challenger', 'success');
    for (let index = 0; index < 8; index += 1) counts = addTrial(counts, 'challenger', 'noResult');
    const view = describeBattle(counts, 'fr');

    expect(view.state).toBe('horizon');
    expect(view.text.state).toBe('Horizon atteint');
    expect(view.text.sentence).toBe(
      'Horizon atteint sans vainqueur : égalité, le Champion garde son titre.',
    );
    expect(view.canAdd).toEqual({ champion: false, challenger: false });
    expect(addTrial(counts, 'champion', 'success')).toBe(counts);
  });

  test('a side at the Horizon takes no more Trials, the other still does', () => {
    let counts = STARTING_BATTLE;
    for (let index = 0; index < 14; index += 1) counts = addTrial(counts, 'champion', 'noResult');
    const view = describeBattle(counts, 'fr');

    expect(view.text.championHorizon).toBe('Essais : 25 sur 25 (Horizon)');
    expect(view.canAdd).toEqual({ champion: false, challenger: true });
    expect(view.state).not.toBe('horizon');
  });

  test('the two percentages always add up to 100', () => {
    let counts = STARTING_BATTLE;
    for (let index = 0; index < 8; index += 1) {
      const view = describeBattle(counts, 'fr');
      expect(
        Number.parseInt(view.text.championPercent) + Number.parseInt(view.text.challengerPercent),
      ).toBe(100);
      expect(view.championShare).toBe(Number.parseInt(view.text.championPercent));
      counts = addTrial(counts, 'champion', 'success');
    }
  });

  test('speaks English', () => {
    const view = describeBattle(STARTING_BATTLE, 'en');

    expect(view.text.state).toBe('Not yet conclusive');
    expect(view.text.challengerPercent).toBe('84%');
    expect(view.text.sentence).toBe(
      'The Challenger is 84% likely to do better than the Champion. It takes 85% to conclude.',
    );
  });
});
