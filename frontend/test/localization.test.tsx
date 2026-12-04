import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { i18n } from '../src/i18n/index';
import { getAllMetadata } from '../src/api/client';
import { errorMessage } from '../src/i18n/errors';
import { UsagePage } from '../src/pages/UsagePage';
import { MetadataPage } from '../src/pages/MetadataPage';

vi.mock('../src/auth', () => ({
	useAuth: () => ({ auth: { loggedIn: false } }),
}));

beforeEach(async () => {
	vi.stubGlobal('window', { location: { origin: 'https://registry.example' } });
	await i18n.changeLanguage('el');
});
afterEach(async () => {
	vi.unstubAllGlobals();
	await i18n.changeLanguage('en');
});

describe('localized registry content', () => {
	it('translates UI labels while showing credential data as stored', () => {
		const entry = {
			vct: 'urn:example:credential',
			name: 'Original Name',
			description: 'Original description',
			display: [{ lang: 'el', name: 'Ελληνικό όνομα' }],
		};
		const markup = renderToStaticMarkup(
			<MemoryRouter initialEntries={['/metadata?identifier=urn:example:credential']}>
				<MetadataPage
					metadata={[entry]}
					loading={false}
					error=""
					onMetadataChanged={async () => {}}
				/>
			</MemoryRouter>,
		);
		expect(markup).toContain('Αναγνωριστικό');
		expect(markup).toMatch(/<dd[^>]*>Original Name<\/dd>/);
		expect(markup).toMatch(/<dd[^>]*>Original description<\/dd>/);
		expect(markup).toContain('urn:example:credential');
	});

	it('preserves and safely escapes API examples in translated guidance', () => {
		const markup = renderToStaticMarkup(
			<MemoryRouter>
				<UsagePage />
			</MemoryRouter>,
		);
		expect(markup).toContain('Προαιρετικά');
		expect(markup).toContain('/type-metadata/all?format=dc%2Bsd-jwt');
		expect(markup).toContain('&lt;identifier&gt;');
		expect(markup).toContain('HTTP 400');
	});

	it('translates API errors using the server error code', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn().mockResolvedValue({
				ok: false,
				status: 404,
				json: async () => ({
					error: 'unknown_identifier',
					message: 'Type metadata entry not found.',
				}),
			}),
		);
		const error = await getAllMetadata().catch((reason: unknown) => reason);
		expect(error).toBeInstanceOf(Error);
		if (!(error instanceof Error)) throw new Error('Expected request error');
		expect(errorMessage(error)).toBe('Η εγγραφή μεταδεδομένων δεν βρέθηκε.');
		await i18n.changeLanguage('en');
		expect(errorMessage(error)).toBe('The metadata entry was not found.');
	});
	it('preserves server diagnostics when translating an existing validation error', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn().mockResolvedValue({
				ok: false,
				status: 400,
				json: async () => ({
					error: 'invalid_metadata',
					message: 'claims[0].path is required',
				}),
			}),
		);
		const error = await getAllMetadata().catch((reason: unknown) => reason);
		if (!(error instanceof Error)) throw new Error('Expected request error');
		expect(errorMessage(error)).toBe(
			'Το έγγραφο μεταδεδομένων δεν είναι έγκυρο. claims[0].path is required',
		);
		await i18n.changeLanguage('en');
		expect(errorMessage(error)).toBe(
			'The metadata document is invalid. claims[0].path is required',
		);
	});
});
