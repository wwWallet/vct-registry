import express, { type Express } from 'express';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { registerReactFrontend } from '../../src/reactFrontend';

vi.mock('../../config', () => ({ branding: { name: 'Acme', primaryColor: '#123456' } }));

describe('Production React frontend', () => {
	const indexTemplate =
		'<!doctype html><html style="--brand-color: __BRAND_PRIMARY_COLOR__"><head><title>__BRAND_NAME__ Registry</title></head><body><div id="root"></div></body></html>';
	let publicPath: string;
	let testApp: Express;

	beforeAll(async () => {
		publicPath = await fs.mkdtemp(path.join(os.tmpdir(), 'vct-registry-react-'));
		const reactPath = path.join(publicPath, 'react');
		await fs.mkdir(path.join(reactPath, 'assets'), { recursive: true });
		await fs.writeFile(path.join(reactPath, 'index.html'), indexTemplate);
		await fs.writeFile(path.join(reactPath, 'assets', 'app-abc123.js'), 'console.log("ok");');

		testApp = express();
		testApp.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
		expect(registerReactFrontend(testApp, publicPath)).toBe(true);
	});

	afterAll(async () => {
		await fs.rm(publicPath, { recursive: true, force: true });
	});

	it.each(['/', '/metadata', '/index.html', '/%69ndex.html'])(
		'serves branded index.html for %s',
		async (route) => {
			const response = await request(testApp)
				.get(route)
				.set('Accept', 'text/html')
				.expect(200);

			expect(response.text).toContain('<title>Acme Registry</title>');
			expect(response.text).toContain('--brand-color: #123456');
			expect(response.text).not.toContain('__BRAND_');
			expect(response.headers['cache-control']).toBe('no-store');
		},
	);

	it('serves a rebuilt index.html without a restart', async () => {
		const indexPath = path.join(publicPath, 'react', 'index.html');
		const rebuiltTemplate = indexTemplate.replace(
			'</body>',
			'<script src="/assets/app-def456.js"></script></body>',
		);
		await fs.writeFile(indexPath, rebuiltTemplate);
		try {
			const response = await request(testApp).get('/').set('Accept', 'text/html').expect(200);

			expect(response.text).toContain('/assets/app-def456.js');
			expect(response.text).toContain('<title>Acme Registry</title>');
		} finally {
			await fs.writeFile(indexPath, indexTemplate);
		}
	});

	it('preserves backend routes', async () => {
		await request(testApp)
			.get('/api/health')
			.set('Accept', 'text/html')
			.expect(200)
			.expect('Content-Type', /json/)
			.expect({ status: 'ok' });
	});

	it('serves hashed assets with immutable caching', async () => {
		const response = await request(testApp).get('/assets/app-abc123.js').expect(200);

		expect(response.headers['cache-control']).toContain('max-age=31536000');
		expect(response.headers['cache-control']).toContain('immutable');
	});

	it('returns 404 for missing assets instead of index.html', async () => {
		const response = await request(testApp)
			.get('/assets/missing.js')
			.set('Accept', '*/*')
			.expect(404);

		expect(response.text).not.toContain('<div id="root">');
	});
});
