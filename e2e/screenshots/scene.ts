/**
 * The fictitious account the screenshots of the landing page show (spec site §5): made-up people and
 * made-up agencies, a Funnel with a Champion history, an open Battle, an Ally circle. Pure data, one
 * story told in each language; `seed.ts` writes it through the API.
 */
import type { Verdict } from '@battlecrm/domain';

export type Locale = 'fr' | 'en';

/** The standard Stages a new User starts with, in the order of the Funnel. */
export const STAGE_KEYS = ['outreach', 'agency', 'client', 'closing'] as const;
export type StageKey = (typeof STAGE_KEYS)[number];

export type Outcome = 'success' | 'no_result' | 'in_progress';

/** What becomes of a Contact after the Success of its Trial: a Stage further on, the Circle, or archived. */
export type Fate = 'agency' | 'client' | 'closing' | 'ally' | 'archived';

export type OrganizationType = 'consultancy' | 'end_client';
export type SceneOrganization = { name: string; type: OrganizationType };
export type SceneContact = { name: string; organization: SceneOrganization; jobTitle: string };

export type ScenePositioning = {
  key: string;
  stage: StageKey;
  label: string;
  channel: 'email' | 'linkedin' | 'phone';
  content: string;
};

export type SceneBattle = {
  stage: StageKey;
  champion: string;
  challenger: string;
  successCriterion: string;
  threshold: 0.8 | 0.85 | 0.9 | 0.95;
  horizon: number;
  openedDaysAgo: number;
  closed: { daysAgo: number; verdict: Verdict; takeaway: string } | null;
  /** The outcomes of each side, in the order the Contacts are sent to it. */
  trials: { champion: Outcome[]; challenger: Outcome[] };
  /** One Contact per Trial, all at Agencies: one Target, so the Assignment alternates exactly. */
  contacts: SceneContact[];
  /** What becomes of each Success, in turn. */
  fates: Fate[];
};

export type Scene = {
  locale: Locale;
  positionings: ScenePositioning[];
  battles: SceneBattle[];
  /** Allies of long standing, and how many days ago each Check-in was. */
  allies: { contact: SceneContact; checkIns: number[] }[];
  /** Contacts just brought into the Funnel, nothing sent yet. */
  fresh: SceneContact[];
  /** The LinkedIn profile the extension shows, of someone not a Contact yet. */
  profile: SceneContact;
};

const words = {
  fr: {
    firstNames: [
      'Camille',
      'Julien',
      'Sophie',
      'Thomas',
      'Émilie',
      'Nicolas',
      'Claire',
      'Mathieu',
      'Laura',
      'Antoine',
      'Manon',
      'Guillaume',
      'Sarah',
      'Benoît',
    ],
    lastNames: [
      'Fontaine',
      'Marchand',
      'Lemoine',
      'Perrin',
      'Garnier',
      'Rousseau',
      'Morel',
      'Chevalier',
      'Lambert',
      'Barbier',
      'Renaud',
      'Caron',
      'Aubert',
      'Mercier',
    ],
    agencyTitles: [
      "Ingénieur d'affaires",
      'Chargée de recrutement',
      'Business manager',
      "Ingénieure d'affaires",
      'Responsable delivery',
    ],
    clientTitles: ['Directrice technique', 'Architecte logiciel', 'Responsable produit'],
    positionings: {
      short: ['Mail court', 'Trois lignes : qui je suis, ce que je fais, mes dispos.'],
      cv: ['Mail + CV joint', 'Le mail court, avec le CV en pièce jointe.'],
      case: [
        'Mail étude de cas',
        'Une mission passée racontée en cinq lignes, avec ses résultats.',
      ],
      linkedin: ['Message LinkedIn perso', 'Un message qui part de leur dernière publication.'],
      agency: ['Appel de qualif', 'Vingt minutes pour cadrer la mission et le TJM.'],
      client: ['Démo de projet', 'Je montre un projet proche du leur, puis je pose mes questions.'],
    },
    successCriterion: 'a demandé mon CV',
    takeaways: {
      first: 'Le CV joint évite un aller-retour : les ESN répondent plus vite.',
      second: "L'étude de cas est trop longue pour un premier mail.",
    },
  },
  en: {
    firstNames: [
      'Emma',
      'Jacob',
      'Olivia',
      'Ethan',
      'Ava',
      'Noah',
      'Mia',
      'Lucas',
      'Grace',
      'Owen',
      'Chloe',
      'Ryan',
      'Hannah',
      'Caleb',
    ],
    lastNames: [
      'Carter',
      'Hughes',
      'Bennett',
      'Foster',
      'Reed',
      'Coleman',
      'Price',
      'Hayes',
      'Brooks',
      'Sullivan',
      'Porter',
      'Wallace',
      'Griffin',
      'Ellis',
    ],
    agencyTitles: [
      'Account manager',
      'Technical recruiter',
      'Business manager',
      'Talent partner',
      'Delivery manager',
    ],
    clientTitles: ['CTO', 'Staff engineer', 'Head of product'],
    positionings: {
      short: ['Short email', 'Three lines: who I am, what I do, when I am free.'],
      cv: ['Email + resume', 'The short email, with my resume attached.'],
      case: ['Case study email', 'A past project told in five lines, with its results.'],
      linkedin: ['Personal LinkedIn note', 'A note that starts from their latest post.'],
      agency: ['Screening call', 'Twenty minutes to frame the project and the rate.'],
      client: ['Project demo', 'I show a project close to theirs, then ask my questions.'],
    },
    successCriterion: 'asked for my resume',
    takeaways: {
      first: 'The attached resume saves a round trip: agencies answer faster.',
      second: 'The case study is too long for a first email.',
    },
  },
} satisfies Record<Locale, unknown>;

/** Made-up companies: the agencies the Battles are fought with, and a few end clients. */
const AGENCIES: SceneOrganization[] = [
  'Ondaxys',
  'Kervalis Conseil',
  'Novanthe',
  'Pixelune Services',
  'Quartzia',
  'Brevalia Tech',
].map((name) => ({ name, type: 'consultancy' }));
const END_CLIENTS: SceneOrganization[] = [
  'Banque Ortelia',
  'Groupe Verdane',
  'Lumio Transports',
].map((name) => ({ name, type: 'end_client' }));

const repeat = <T>(value: T, count: number): T[] => Array.from({ length: count }, () => value);

/** The scene in a language: the same story, its names and words in that language. */
export function sceneOf(locale: Locale): Scene {
  const text = words[locale];
  const { firstNames, lastNames } = text;
  let next = 0;
  /** Every pair of names once: the first name turns fastest, the last name shifts each round. */
  const person = (organization: SceneOrganization, jobTitle: string): SceneContact => {
    const index = next++;
    const first = firstNames[index % firstNames.length];
    const last = lastNames[(index + Math.floor(index / firstNames.length)) % lastNames.length];
    return { name: `${first} ${last}`, organization, jobTitle };
  };
  const agencyContacts = (count: number) =>
    Array.from({ length: count }, (_, index) =>
      person(
        AGENCIES[index % AGENCIES.length] ?? AGENCIES[0]!,
        text.agencyTitles[index % text.agencyTitles.length] ?? '',
      ),
    );

  const positioning = (
    key: keyof typeof text.positionings,
    stage: StageKey,
    channel: ScenePositioning['channel'],
  ): ScenePositioning => {
    const [label = '', content = ''] = text.positionings[key];
    return { key, stage, label, channel, content };
  };

  const battles: SceneBattle[] = [
    {
      stage: 'outreach',
      champion: 'short',
      challenger: 'cv',
      successCriterion: text.successCriterion,
      threshold: 0.85,
      horizon: 25,
      openedDaysAgo: 170,
      closed: { daysAgo: 125, verdict: 'challenger_wins', takeaway: text.takeaways.first },
      trials: {
        champion: [
          ...repeat<Outcome>('no_result', 4),
          'success',
          ...repeat<Outcome>('no_result', 4),
          'success',
        ],
        challenger: [
          'success',
          'success',
          'no_result',
          'success',
          'success',
          'no_result',
          'success',
          'success',
          'no_result',
          'success',
        ],
      },
      contacts: agencyContacts(20),
      fates: [
        'ally',
        'archived',
        'archived',
        'ally',
        'archived',
        'archived',
        'archived',
        'archived',
        'archived',
      ],
    },
    {
      stage: 'outreach',
      champion: 'cv',
      challenger: 'case',
      successCriterion: text.successCriterion,
      threshold: 0.85,
      horizon: 25,
      openedDaysAgo: 120,
      closed: { daysAgo: 70, verdict: 'title_defended', takeaway: text.takeaways.second },
      trials: {
        champion: [
          'success',
          'no_result',
          'success',
          'success',
          'success',
          'no_result',
          'success',
          'success',
          'no_result',
          'success',
        ],
        challenger: [
          'no_result',
          'no_result',
          'success',
          ...repeat<Outcome>('no_result', 3),
          'success',
          'no_result',
          'success',
          'no_result',
        ],
      },
      contacts: agencyContacts(20),
      fates: [
        'archived',
        'ally',
        'archived',
        'archived',
        'closing',
        'archived',
        'archived',
        'archived',
        'archived',
        'archived',
      ],
    },
    {
      stage: 'outreach',
      champion: 'cv',
      challenger: 'linkedin',
      successCriterion: text.successCriterion,
      threshold: 0.9,
      horizon: 25,
      openedDaysAgo: 60,
      closed: null,
      trials: {
        champion: [
          'no_result',
          'success',
          'no_result',
          'no_result',
          'success',
          'no_result',
          'success',
          'no_result',
          'success',
          'no_result',
          'in_progress',
          'in_progress',
        ],
        challenger: [
          'success',
          'success',
          'no_result',
          'success',
          'success',
          'no_result',
          'success',
          'no_result',
          'success',
          'success',
          'no_result',
          'in_progress',
        ],
      },
      contacts: agencyContacts(24),
      fates: [
        'closing',
        'client',
        'ally',
        'client',
        'client',
        'agency',
        'agency',
        'agency',
        'agency',
        'agency',
        'agency',
      ],
    },
  ];

  const allyOrganizations = [END_CLIENTS[0], AGENCIES[1], END_CLIENTS[1], END_CLIENTS[2]];
  const allies = [[12, 64], [41], [19, 88, 150], [33, 95]].map((checkIns, index) => ({
    contact: person(
      allyOrganizations[index] ?? AGENCIES[0]!,
      text.clientTitles[index % text.clientTitles.length] ?? '',
    ),
    checkIns,
  }));

  return {
    locale,
    positionings: [
      positioning('short', 'outreach', 'email'),
      positioning('cv', 'outreach', 'email'),
      positioning('case', 'outreach', 'email'),
      positioning('linkedin', 'outreach', 'linkedin'),
      positioning('agency', 'agency', 'phone'),
      positioning('client', 'client', 'phone'),
    ],
    battles,
    allies,
    fresh: agencyContacts(2),
    profile: person(AGENCIES[4] ?? AGENCIES[0]!, text.agencyTitles[0] ?? ''),
  };
}

/**
 * When each Contact of a Battle is sent its Positioning, and when its Trial is settled: spread from the
 * opening to a few days before the closing, or before today for the open Battle.
 */
export function trialDays(battle: SceneBattle): { sentDaysAgo: number; answeredDaysAgo: number }[] {
  const count = battle.contacts.length;
  const first = battle.openedDaysAgo - 1;
  const last = (battle.closed?.daysAgo ?? 0) + 5;
  return battle.contacts.map((_, index) => {
    const sentDaysAgo = first - Math.round((index * (first - last)) / Math.max(1, count - 1));
    return { sentDaysAgo, answeredDaysAgo: sentDaysAgo - 3 };
  });
}
