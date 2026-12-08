import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import typeMetadataManagementRouter from '../../src/routes/typeMetadataManagement';
import typeMetadataRouter from '../../src/routes/typeMetadata';
import {
	createTypeMetadata,
	getTypeMetadataByIdentifier,
	getTypeMetadataEntry,
	updateTypeMetadataByIdentifier,
} from '../../src/db/typeMetadata';
import { MsoMdocTypeMetadata } from '../../src/schemas/metadata';

vi.mock('../../src/server', () => ({ db: {} }));

vi.mock('../../src/db/typeMetadata', () => ({
	createTypeMetadata: vi.fn(),
	getTypeMetadataByIdentifier: vi.fn(),
	getTypeMetadataEntry: vi.fn(),
	updateTypeMetadataByIdentifier: vi.fn(),
	deleteTypeMetadataByIdentifier: vi.fn(),
	getAllTypeMetadata: vi.fn().mockResolvedValue([]),
}));

const app = express();
app.use(express.json());
app.use('/api/type-metadata', typeMetadataManagementRouter);
app.use('/type-metadata', typeMetadataRouter);

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(getTypeMetadataByIdentifier).mockResolvedValue(undefined);
	vi.mocked(createTypeMetadata).mockResolvedValue(1);
	vi.mocked(updateTypeMetadataByIdentifier).mockResolvedValue(1);
	vi.mocked(getTypeMetadataEntry).mockResolvedValue({
		format: 'mso_mdoc',
		metadata: { doctype: 'org.example.document' },
	});
});

describe('Metadata formats', () => {
	it('rejects an empty mdoc display array', () => {
		expect(
			MsoMdocTypeMetadata.safeParse({
				doctype: 'org.example.document',
				display: [],
			}).success,
		).toBe(false);
	});

	it('rejects case-insensitive duplicate mdoc display locales', () => {
		const result = MsoMdocTypeMetadata.safeParse({
			doctype: 'org.example.document',
			display: [
				{ name: 'Document', locale: 'en-US' },
				{ name: 'Document duplicate', locale: 'en-us' },
			],
		});
		expect(result.success).toBe(false);
		if (!result.success) {
			expect(result.error.issues[0]).toMatchObject({
				message: 'Duplicate display locale "en-us"',
				path: ['display', 1, 'locale'],
			});
		}
	});

	it.each([
		['invalid', [{ path: ['given_name'], svg_id: '1-invalid' }], ['claims', 0, 'svg_id']],
		[
			'duplicate',
			[
				{ path: ['given_name'], svg_id: 'name' },
				{ path: ['family_name'], svg_id: 'name' },
			],
			['claims', 1, 'svg_id'],
		],
	] as const)('rejects %s mdoc SVG identifiers', (_case, claims, path) => {
		const result = MsoMdocTypeMetadata.safeParse({
			doctype: 'org.example.document',
			claims,
		});
		expect(result.success).toBe(false);
		if (!result.success) expect(result.error.issues[0].path).toEqual(path);
	});

	it.each(['create', 'edit', 'delete'])(
		'uses generic identifier errors for %s',
		async (operation) => {
			const missing = await request(app)
				.post(`/api/type-metadata/${operation}`)
				.send({ format: 'dc+sd-jwt' })
				.expect(400);
			expect(missing.body.error).toBe('missing_identifier');
			const invalid = await request(app)
				.post(`/api/type-metadata/${operation}`)
				.send({ identifier: ['bad'], format: 'dc+sd-jwt' })
				.expect(400);
			expect(invalid.body.error).toBe('invalid_identifier');
		},
	);

	it('uses generic lookup errors', async () => {
		const missing = await request(app).get('/api/type-metadata/entry').expect(400);
		expect(missing.body.error).toBe('missing_identifier');
		vi.mocked(getTypeMetadataEntry).mockResolvedValue(undefined);
		const unknown = await request(app)
			.get('/api/type-metadata/entry?identifier=unknown')
			.expect(404);
		expect(unknown.body.error).toBe('unknown_identifier');
	});

	it('uses a generic duplicate identifier error', async () => {
		vi.mocked(getTypeMetadataByIdentifier).mockResolvedValue({ vct: 'existing' });
		const { body } = await request(app)
			.post('/api/type-metadata/create')
			.send({ identifier: 'existing', format: 'dc+sd-jwt' })
			.expect(400);
		expect(body.error).toBe('identifier_already_exists');
	});

	it('uses a generic identifier mismatch error', async () => {
		const { body } = await request(app)
			.post('/api/type-metadata/edit')
			.send({ identifier: 'org.example.document', metadata: { doctype: 'different' } })
			.expect(400);
		expect(body.error).toBe('identifier_mismatch');
	});

	it.each(['create', 'edit', 'preview'])(
		'uses a generic missing metadata error for %s',
		async (operation) => {
			const { body } = await request(app)
				.post(`/api/type-metadata/${operation}`)
				.send({ identifier: 'org.example.document', format: 'mso_mdoc' })
				.expect(400);
			expect(body.error).toBe('missing_metadata');
		},
	);

	it('serves an mdoc schema requiring doctype', async () => {
		const { body } = await request(app).get('/type-metadata/schema/mso_mdoc').expect(200);
		expect(body.required).toEqual(['doctype']);
		expect(JSON.stringify(body)).not.toContain('uri#integrity');
		expect(body.properties.display.items.properties).toHaveProperty('background_color');
		expect(body.properties.claims.items.properties.display.items.properties).toHaveProperty(
			'name',
		);
		expect(Object.keys(body.properties).sort()).toEqual(['claims', 'display', 'doctype']);
	});

	it.each(['sdjwt', 'mdoc', 'unknown', 'constructor', 'toString'])(
		'rejects unsupported schema format %s',
		async (format) => {
			const { body } = await request(app).get(`/type-metadata/schema/${format}`).expect(400);
			expect(body.error).toBe('invalid_format');
		},
	);

	it.each(['dc+sd-jwt', 'mso_mdoc'] as const)(
		'creates and persists %s metadata',
		async (format) => {
			const id = 'org.example.document';
			const metadata =
				format === 'mso_mdoc'
					? {
							doctype: id,
							display: [{ name: 'Document', background_color: '#abcdef' }],
							claims: [{ path: ['ns', 'surname'], display: [{ name: 'Surname' }] }],
						}
					: { vct: id };
			await request(app)
				.post('/api/type-metadata/create')
				.send({ identifier: id, format, metadata })
				.expect(200);
			expect(createTypeMetadata).toHaveBeenCalledWith(
				expect.anything(),
				id,
				metadata,
				format,
			);
		},
	);

	it('requires an explicit format on create', async () => {
		const metadata = { vct: 'urn:example:test' };
		const { body } = await request(app)
			.post('/api/type-metadata/create')
			.send({ identifier: metadata.vct, metadata })
			.expect(400);
		expect(body.error).toBe('invalid_format');
		expect(createTypeMetadata).not.toHaveBeenCalled();
	});

	it.each(['other', 'sdjwt', 'mdoc'])('rejects unsupported format %s', async (format) => {
		await request(app).post('/api/type-metadata/create').send({ format }).expect(400);
		expect(createTypeMetadata).not.toHaveBeenCalled();
	});

	it('rejects metadata from the wrong schema', async () => {
		await request(app)
			.post('/api/type-metadata/create')
			.send({
				identifier: 'urn:example:test',
				format: 'mso_mdoc',
				metadata: { vct: 'urn:example:test' },
			})
			.expect(400);
		expect(createTypeMetadata).not.toHaveBeenCalled();
	});

	it('loads the stored format alongside metadata for editing', async () => {
		const { body } = await request(app)
			.get('/api/type-metadata/entry?identifier=org.example.document')
			.expect(200);
		expect(body).toEqual({ format: 'mso_mdoc', metadata: { doctype: 'org.example.document' } });
	});

	it('edits mdoc using the stored format even when the request omits it', async () => {
		const metadata = { doctype: 'org.example.document', display: [{ name: 'Updated' }] };
		await request(app)
			.post('/api/type-metadata/edit')
			.send({ identifier: metadata.doctype, metadata })
			.expect(200);
		expect(updateTypeMetadataByIdentifier).toHaveBeenCalledWith(
			expect.anything(),
			metadata.doctype,
			metadata,
		);
	});

	it('rejects a format change on edit', async () => {
		await request(app)
			.post('/api/type-metadata/edit')
			.send({
				identifier: 'org.example.document',
				format: 'dc+sd-jwt',
				metadata: { vct: 'org.example.document' },
			})
			.expect(400);
		expect(updateTypeMetadataByIdentifier).not.toHaveBeenCalled();
	});

	it('rejects changing the mdoc identifier on edit', async () => {
		await request(app)
			.post('/api/type-metadata/edit')
			.send({
				identifier: 'org.example.document',
				metadata: { doctype: 'another.document' },
			})
			.expect(400);
		expect(updateTypeMetadataByIdentifier).not.toHaveBeenCalled();
	});
});
