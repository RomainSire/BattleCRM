import { expect, type APIRequestContext } from '@playwright/test';
import { z } from 'zod';

import { database, TIME_ZONE } from '../tests/support/fixtures.ts';
import {
  trialDays,
  type Fate,
  type Outcome,
  type Scene,
  type SceneContact,
  type StageKey,
} from './scene.ts';

/** What the seed reads of the answers of the API. */
const withId = z.array(z.object({ id: z.string() }));
const changes = z.object({
  changes: z.object({
    contacts: withId,
    organizations: z.array(z.object({ id: z.string(), name: z.string() })),
    battles: withId,
  }),
});
const revealed = z.object({
  assignment: z.object({ positioningId: z.string() }).nullable(),
});
const summary = z.object({
  stages: z.array(z.object({ id: z.string(), archived: z.boolean() })),
  positionings: z.array(z.object({ id: z.string(), label: z.string() })),
});

/** The local day `daysAgo` days before today, for the Users the screenshots are taken with. */
export function dayAgo(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 86_400_000).toLocaleDateString('sv-SE', {
    timeZone: TIME_ZONE,
  });
}

/** What the seed knows once written: the ids the screens are opened with. */
export type Seeded = { stageIds: Record<StageKey, string> };

/**
 * Writes `scene` for the User signed in on `request`, through the API as the SPA would; then moves
 * back in time what the API dates from its own clock (openings and closings of Battles, changes of
 * Status and of Stage), so that the history spreads over months as the Trials do.
 */
export async function seedScene(
  request: APIRequestContext,
  email: string,
  scene: Scene,
): Promise<Seeded> {
  const post = async (path: string, data: object) => {
    const response = await request.post(`/api${path}`, { data });
    expect(response.ok(), `${path}: ${await response.text()}`).toBe(true);
    return response.json() as Promise<unknown>;
  };

  const before = summary.parse(await (await request.get('/api/summary')).json());
  const stages = before.stages.filter(({ archived }) => !archived);
  const stageAt = (index: number) => stages[index]?.id ?? '';
  // The standard Stages, in the order of the Funnel.
  const stageIds: Record<StageKey, string> = {
    outreach: stageAt(0),
    agency: stageAt(1),
    client: stageAt(2),
    closing: stageAt(3),
  };

  const positioningIds = new Map<string, string>();
  const channels = new Map<string, string>();
  for (const { key, stage, label, channel, content } of scene.positionings) {
    await post('/positionings', {
      stageId: stageIds[stage],
      label,
      channel,
      content,
      followUps: [{ days: 3 }, { days: 7 }],
      responseWindowDays: 14,
    });
    const created = summary.parse(await (await request.get('/api/summary')).json());
    const id = created.positionings.find((positioning) => positioning.label === label)?.id ?? '';
    positioningIds.set(key, id);
    channels.set(id, channel);
  }
  const positioning = (key: string) => positioningIds.get(key) ?? '';

  const organizationIds = new Map<string, string>();
  /** A new Contact, its Organization created with the first one that works there. */
  const addContact = async (contact: SceneContact, status: 'prospecting' | 'ally') => {
    const { organization } = contact;
    const known = organizationIds.get(organization.name);
    const answer = changes.parse(
      await post('/contacts', {
        name: contact.name,
        jobTitle: contact.jobTitle,
        status,
        ...(status === 'prospecting' && { stageId: stageIds.outreach }),
        ...(known ? { organizationId: known } : { newOrganization: organization }),
      }),
    );
    for (const { id, name } of answer.changes.organizations) organizationIds.set(name, id);
    const id = answer.changes.contacts[0]?.id;
    if (!id) throw new Error(`${contact.name} was not added`);
    return id;
  };

  /**
   * What becomes of a Contact after its Success, answered `daysAgo`: its next step lately, spread over
   * the last days, so that the screens show Follow-ups due now and soon rather than months late.
   */
  let followed = 0;
  const follow = async (contactId: string, fate: Fate, daysAgo: number) => {
    followed += 1;
    const lately = Math.max(1, Math.min(daysAgo - 1, 1 + (followed % 6)));
    if (fate === 'client' || fate === 'closing') {
      await post(`/contacts/${contactId}/change-stage`, { stageId: stageIds[fate] });
    }
    if (fate === 'agency' || fate === 'client') {
      await post(`/contacts/${contactId}/use-positioning`, {
        positioningId: positioning(fate),
        occurredOn: dayAgo(lately),
      });
    }
    if (fate === 'ally' || fate === 'archived') {
      await post(`/contacts/${contactId}/change-status`, { status: fate });
    }
    if (fate === 'ally') {
      await post(`/contacts/${contactId}/check-in`, {
        channel: 'meeting',
        occurredOn: dayAgo(Math.max(1, Math.min(daysAgo - 1, 5 * (followed % 5) + 3))),
      });
    }
  };

  let titleHolder: string | undefined;
  const battleDates: { id: string; openedDaysAgo: number; closedDaysAgo: number | null }[] = [];
  for (const battle of scene.battles) {
    const stageId = stageIds[battle.stage];
    const opened = changes.parse(
      await post('/battles', {
        stageId,
        ...(titleHolder === undefined && { championId: positioning(battle.champion) }),
        challengerId: positioning(battle.challenger),
        successCriterion: battle.successCriterion,
        target: null,
        threshold: battle.threshold,
        horizon: battle.horizon,
      }),
    );
    const battleId = opened.changes.battles[0]?.id ?? '';
    const queues: Record<string, Outcome[]> = {
      [positioning(battle.champion)]: [...battle.trials.champion],
      [positioning(battle.challenger)]: [...battle.trials.challenger],
    };
    const fates = [...battle.fates];
    const days = trialDays(battle);
    for (const [index, contact] of battle.contacts.entries()) {
      const { sentDaysAgo, answeredDaysAgo } = days[index] ?? {
        sentDaysAgo: 1,
        answeredDaysAgo: 0,
      };
      const contactId = await addContact(contact, 'prospecting');
      const { assignment } = revealed.parse(
        await post(`/contacts/${contactId}/reveal-assignment`, {}),
      );
      const positioningId = assignment?.positioningId ?? '';
      const outcome = queues[positioningId]?.shift();
      if (outcome === undefined) throw new Error(`No Trial left for ${positioningId}`);
      await post(`/contacts/${contactId}/use-positioning`, {
        positioningId,
        occurredOn: dayAgo(sentDaysAgo),
      });
      if (outcome === 'success') {
        await post(`/contacts/${contactId}/record-reply`, {
          occurredOn: dayAgo(answeredDaysAgo),
          channel: channels.get(positioningId),
          trialOutcome: 'success',
          cancelFollowUp: true,
          stageId: stageIds.agency,
        });
        const fate = fates.shift();
        if (fate === undefined) throw new Error('A Success without its fate');
        await follow(contactId, fate, answeredDaysAgo);
      } else if (outcome === 'no_result') {
        // The first Follow-up done, then nothing: back to the Pool.
        await post(`/contacts/${contactId}/follow-up`, { occurredOn: dayAgo(answeredDaysAgo) });
        await post(`/contacts/${contactId}/settle-trial`, { outcome: 'no_result', status: 'pool' });
      }
    }
    if (battle.closed) {
      await post(`/battles/${battleId}/close`, {
        verdict: battle.closed.verdict,
        takeaway: battle.closed.takeaway,
      });
    }
    titleHolder =
      battle.closed?.verdict === 'challenger_wins' ? battle.challenger : battle.champion;
    battleDates.push({
      id: battleId,
      openedDaysAgo: battle.openedDaysAgo,
      closedDaysAgo: battle.closed?.daysAgo ?? null,
    });
  }

  for (const { contact, checkIns } of scene.allies) {
    const contactId = await addContact(contact, 'ally');
    for (const daysAgo of checkIns.toSorted((a, b) => b - a)) {
      await post(`/contacts/${contactId}/check-in`, {
        channel: 'meeting',
        occurredOn: dayAgo(daysAgo),
      });
    }
  }
  for (const contact of scene.fresh) await addContact(contact, 'prospecting');

  await backdate(email, battleDates);
  return { stageIds };
}

/** Noon in Paris, `daysAgo` days before today. */
const instantAgo = (daysAgo: number) => `${dayAgo(daysAgo)}T12:00:00+01:00`;

/** The kinds of Interactions the API dates from its own clock: the others are dated by the User. */
const CLOCK_KINDS = `('contact_added', 'status_changed', 'stage_changed')`;

async function backdate(
  email: string,
  battles: { id: string; openedDaysAgo: number; closedDaysAgo: number | null }[],
) {
  // Each change takes the day of the dated Interaction of its Contact written just before it (the
  // reply that moved it on), or just after it for the addition (its first use).
  await database(
    `update interaction i set (local_date, occurred_at) = (
       select d.local_date, d.occurred_at from interaction d
       where d.user_id = i.user_id and d.contact_id = i.contact_id and d.kind not in ${CLOCK_KINDS}
       order by d.recorded_at > i.recorded_at,
         case when d.recorded_at <= i.recorded_at then -extract(epoch from d.recorded_at)
              else extract(epoch from d.recorded_at) end
       limit 1)
     where i.user_id = (select id from "user" where email = $1)
       and i.kind in ${CLOCK_KINDS}
       and exists (select 1 from interaction d
                   where d.user_id = i.user_id and d.contact_id = i.contact_id
                     and d.kind not in ${CLOCK_KINDS})`,
    [email],
  );
  for (const { id, openedDaysAgo, closedDaysAgo } of battles) {
    if (closedDaysAgo !== null) {
      // The Positioning a closing archived is archived at the instant of the closing.
      await database(
        `update positioning p set archived_at = $2 from battle b
         where b.id = $1 and p.user_id = b.user_id and p.archived_at = b.closed_at`,
        [id, instantAgo(closedDaysAgo)],
      );
    }
    await database(
      `update battle set opened_on = $2, opened_at = $3, closed_on = $4, closed_at = $5 where id = $1`,
      [
        id,
        dayAgo(openedDaysAgo),
        instantAgo(openedDaysAgo),
        closedDaysAgo === null ? null : dayAgo(closedDaysAgo),
        closedDaysAgo === null ? null : instantAgo(closedDaysAgo),
      ],
    );
  }
}
