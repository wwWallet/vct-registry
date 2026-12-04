import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import el from './locales/el.json';

export const locales = {
	en: { label: 'English', shortLabel: 'EN', messages: en },
	el: { label: 'Ελληνικά', shortLabel: 'ΕΛ', messages: el },
} satisfies Record<string, { label: string; shortLabel: string; messages: typeof en }>;

export type Locale = keyof typeof locales;
export const defaultLocale: Locale = 'en';
export const supportedLocales = Object.keys(locales) as Locale[];
const storageKey = 'registry.locale';

export function isLocale(value: unknown): value is Locale {
	return typeof value === 'string' && Object.hasOwn(locales, value);
}

function initialLocale(): Locale {
	try {
		const saved = localStorage.getItem(storageKey);
		if (isLocale(saved)) return saved;
	} catch {
		// Storage can be unavailable; browser preferences still work.
	}
	const preferred = typeof navigator === 'undefined' ? [] : navigator.languages;
	for (const language of preferred) {
		const base = language.toLowerCase().split('-')[0];
		if (isLocale(base)) return base;
	}
	return defaultLocale;
}

export const i18n = createInstance();
// Resources are bundled, so initialize synchronously: translations are ready on import.
void i18n.use(initReactI18next).init({
	initAsync: false,
	resources: Object.fromEntries(
		supportedLocales.map((locale) => [locale, { translation: locales[locale].messages }]),
	),
	lng: initialLocale(),
	supportedLngs: supportedLocales,
	fallbackLng: defaultLocale,
	load: 'languageOnly',
	interpolation: { escapeValue: false }, // React escapes rendered text.
});

function setDocumentLanguage(language: Locale) {
	if (typeof document !== 'undefined') document.documentElement.lang = language;
}

if (isLocale(i18n.language)) setDocumentLanguage(i18n.language);

// Registered after init so only explicit changes are saved, not the detected initial language.
i18n.on('languageChanged', (language) => {
	if (!isLocale(language)) return;
	setDocumentLanguage(language);
	try {
		localStorage.setItem(storageKey, language);
	} catch {
		// Keep language selection working without persistent storage.
	}
});
