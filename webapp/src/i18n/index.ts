import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import common from './en/common.json';

/**
 * All user-facing text comes from translation files (DI-UI-06, docs/04 §12).
 * English at launch (DI-NFR-07).
 */
export const defaultNS = 'common';
export const resources = { en: { common } } as const;

void i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  defaultNS,
  ns: [defaultNS],
  // React already escapes rendered text; translations are never injected as HTML.
  interpolation: { escapeValue: false },
});

// WCAG 3.1.1 / CMP-A11Y-19: the page language follows the selected language.
function syncDocumentLanguage(lng: string): void {
  document.documentElement.lang = lng;
}
syncDocumentLanguage(i18n.language);
i18n.on('languageChanged', syncDocumentLanguage);

export default i18n;
