import { describe, expect, test } from 'vitest';

import { addTrial, describeBattle, STARTING_BATTLE } from './battle-island.ts';

describe('the Battle island', () => {
  test('starts on a Battle already in progress, not yet conclusive, worded as in the app', () => {
    const view = describeBattle(STARTING_BATTLE, 'fr');

    expect(view.state).toBe('not_yet');
    expect(view.text.state).toBe('Pas encore concluante');
    expect(view.text.sentence).toBe(
      'Message LinkedIn perso a 84 % de chances de faire mieux que Mail + CV joint. Il en faut 85 % pour conclure.',
    );
    expect(view.text.banner).toBe('');
    expect(view.minimum).toEqual({ champion: true, challenger: true, successes: true });
    expect(view.text.championProgress).toBe('Mail + CV joint : 11/10 terminés · 11/25 commencés');
    expect(view.text.challengerProgress).toBe(
      'Message LinkedIn perso : 12/10 terminés · 12/25 commencés',
    );
    expect(view.text.successesProgress).toBe('Succès au total : 11/5');
    expect(view.position).toBeGreaterThan(84);
    expect(view.position).toBeLessThan(85);
  });

  test('one more success for the Challenger makes it conclusive: the User closes it', () => {
    const view = describeBattle(addTrial(STARTING_BATTLE, 'challenger', 'success'), 'fr');

    expect(view.state).toBe('conclusive');
    expect(view.text.state).toBe('Concluante : tu peux clôturer');
    expect(view.text.challengerProgress).toBe(
      'Message LinkedIn perso : 13/10 terminés · 13/25 commencés',
    );
    expect(view.text.sentence).toBe(
      'Message LinkedIn perso a 88 % de chances de faire mieux que Mail + CV joint. La Battle est concluante.',
    );
    expect(view.text.bannerTitle).toBe('Concluante.');
    expect(view.text.banner).toBe(
      "Message LinkedIn perso l'emporte selon la Règle de victoire. C'est toi qui décides de clôturer la Battle.",
    );
  });

  test('the Champion can take the lead back', () => {
    let counts = STARTING_BATTLE;
    for (let index = 0; index < 8; index += 1) counts = addTrial(counts, 'champion', 'success');
    const view = describeBattle(counts, 'fr');

    expect(view.state).toBe('not_yet');
    expect(view.text.sentence).toMatch(/^Mail \+ CV joint a \d+ % de chances de faire mieux/);
    expect(view.position).toBeLessThan(50);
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
      'Horizon atteint sans vainqueur : égalité. Mail + CV joint garde son titre.',
    );
    expect(view.text.bannerTitle).toBe('Horizon atteint.');
    expect(view.canAdd).toEqual({ champion: false, challenger: false });
    expect(addTrial(counts, 'champion', 'success')).toBe(counts);
  });

  test('a side at the Horizon takes no more Trials, the other still does', () => {
    let counts = STARTING_BATTLE;
    for (let index = 0; index < 14; index += 1) counts = addTrial(counts, 'champion', 'noResult');
    const view = describeBattle(counts, 'fr');

    expect(view.text.championProgress).toBe('Mail + CV joint : 25/10 terminés · 25/25 commencés');
    expect(view.canAdd).toEqual({ champion: false, challenger: true });
    expect(view.state).not.toBe('horizon');
  });

  test('speaks English', () => {
    const view = describeBattle(STARTING_BATTLE, 'en');

    expect(view.text.state).toBe('Not yet conclusive');
    expect(view.text.sentence).toBe(
      'Personal LinkedIn note has a 84% chance of doing better than Email + resume. It takes 85% to conclude.',
    );
  });
});
