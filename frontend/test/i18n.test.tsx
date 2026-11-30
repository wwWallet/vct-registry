import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { LanguageSelector } from '../src/components/LanguageSelector';
import el from '../src/i18n/locales/el.json';
import en from '../src/i18n/locales/en.json';

const storageKey = 'registry.locale';

beforeEach(() => {
	vi.resetModules();
	vi.stubGlobal('localStorage', { getItem: () => null, setItem: vi.fn() });
	vi.stubGlobal('navigator', { languages: ['en-US'] });
});
afterEach(() => vi.unstubAllGlobals());

function loadLocalization() {
	return import('../src/i18n/index');
}

function Example() {
	const { t } = useTranslation();
	return (
		<>
			<h1>{t('nav.home')}</h1>
			<LanguageSelector />
		</>
	);
}

function dictionaryKeys(value: object, prefix = ''): string[] {
	return Object.entries(value)
		.flatMap(([key, entry]) =>
			typeof entry === 'string'
				? [`${prefix}${key}`]
				: dictionaryKeys(entry, `${prefix}${key}.`),
		)
		.sort();
}

describe('registry localization', () => {
	it('supports English and Greek and rejects inherited object keys', async () => {
		const { isLocale } = await loadLocalization();
		expect(isLocale('en')).toBe(true);
		expect(isLocale('el')).toBe(true);
		expect(isLocale('fr')).toBe(false);
		expect(isLocale('constructor')).toBe(false);
	});

	it.each([
		['en', ['el-GR'], 'en'],
		['el', ['en-US'], 'el'],
		['fr', ['fr-FR', 'EL-gr', 'en'], 'el'],
		[null, ['fr-FR'], 'en'],
		[null, [], 'en'],
	] as const)(
		'resolves saved %s and browser languages %j to %s',
		async (saved, preferred, expected) => {
			vi.stubGlobal('localStorage', { getItem: () => saved, setItem: vi.fn() });
			vi.stubGlobal('navigator', { languages: preferred });
			const { i18n } = await loadLocalization();
			expect(i18n.resolvedLanguage).toBe(expected);
		},
	);

	it('keeps both dictionaries complete', () => {
		expect(dictionaryKeys(el)).toEqual(dictionaryKeys(en));
	});

	it('renders Greek translations and the saved language selection', async () => {
		const getItem = vi.fn(() => 'el');
		vi.stubGlobal('localStorage', { getItem, setItem: vi.fn() });
		const { i18n } = await loadLocalization();
		const markup = renderToStaticMarkup(
			<I18nextProvider i18n={i18n}>
				<Example />
			</I18nextProvider>,
		);
		expect(getItem).toHaveBeenCalledWith(storageKey);
		expect(markup).toContain('<h1>Αρχική</h1>');
		expect(markup).toContain('aria-label="Γλώσσα"');
		expect(markup).toContain('value="el" lang="el" selected=""');
	});

	it('continues working when storage is blocked', async () => {
		const blocked = () => {
			throw new Error('blocked');
		};
		vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
		const { i18n } = await loadLocalization();
		await i18n.changeLanguage('el');
		expect(i18n.t('nav.home')).toBe('Αρχική');
	});

	it('updates translations, document language and storage when switching languages', async () => {
		const setItem = vi.fn();
		vi.stubGlobal('localStorage', { getItem: () => 'en', setItem });
		vi.stubGlobal('document', { documentElement: { lang: '' } });
		const { i18n } = await loadLocalization();
		expect(document.documentElement.lang).toBe('en');
		expect(setItem).not.toHaveBeenCalled();
		await i18n.changeLanguage('el');
		expect(i18n.t('nav.home')).toBe('Αρχική');
		expect(document.documentElement.lang).toBe('el');
		expect(setItem).toHaveBeenLastCalledWith(storageKey, 'el');
		await i18n.changeLanguage('en');
		expect(i18n.t('nav.home')).toBe('Home');
		expect(document.documentElement.lang).toBe('en');
	});

	it('initializes once and preserves subsequent language changes', async () => {
		const first = await loadLocalization();
		await first.i18n.changeLanguage('el');
		const second = await loadLocalization();
		expect(second.i18n).toBe(first.i18n);
		expect(second.i18n.resolvedLanguage).toBe('el');
	});

	it('falls back to English when a Greek translation is empty', async () => {
		const { i18n } = await loadLocalization();
		await i18n.changeLanguage('el');
		i18n.addResource('el', 'translation', 'nav.home', '');
		expect(i18n.t('nav.home')).toBe('Home');
	});
});
