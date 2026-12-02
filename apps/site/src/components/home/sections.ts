import { m } from '@battlecrm/i18n';

import type { Locale } from '../../i18n.ts';

/**
 * The sections of the home page after the hook, in the order of spec landing §2: the id of each is its
 * anchor, the same in both languages; the header lists them all.
 */
export const sections = {
  problem: m.site_problem_title,
  'how-it-works': m.site_how_title,
  'daily-use': m.site_daily_title,
  principles: m.site_principles_title,
} as const;

export type SectionId = keyof typeof sections;

export const sectionTitle = (id: SectionId, locale: Locale) => sections[id]({}, { locale });
