/**
 * The languages of the landing and the address of each page in each of them (spec landing §6).
 * French at the root, English under /en/; never a redirect by Accept-Language.
 */
export const locales = ['fr', 'en'] as const;
export type Locale = (typeof locales)[number];

/** The name of each language, in that language: what the language switcher shows. */
export const languageNames: Record<Locale, string> = { fr: 'Français', en: 'English' };

/** Every page of the landing, by language. A new page gets a line here. */
export const routes = {
  home: { fr: '/', en: '/en/' },
  legalNotice: { fr: '/mentions-legales', en: '/en/legal-notice' },
} as const satisfies Record<string, Record<Locale, string>>;

export type PageId = keyof typeof routes;

export function otherLocale(locale: Locale): Locale {
  return locale === 'fr' ? 'en' : 'fr';
}
