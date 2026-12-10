import { describe, expect, it, vi } from 'vitest';
import { resolveConfig } from 'vite';
import { getBranding, renderBrandingHtml } from '../../src/brandingHtml.cjs';

describe('branding HTML', () => {
	it('preserves literal dollar signs and placeholder text in development and production', async () => {
		const name = 'Pay$$ __BRAND_PRIMARY_COLOR__';
		const template =
			'<title>__BRAND_NAME__</title><style>:root{color:__BRAND_PRIMARY_COLOR__}</style>';
		vi.stubEnv('BRAND_NAME', name);
		vi.stubEnv('BRAND_PRIMARY_COLOR', '#123456');
		try {
			const config = await resolveConfig({ configFile: 'frontend/vite.config.ts' }, 'serve');
			const transform = config.plugins.find(
				(plugin) => plugin.name === 'registry-branding',
			)?.transformIndexHtml;
			expect(typeof transform).toBe('function');
			const expected = `<title>${name}</title><style>:root{color:#123456}</style>`;
			expect(transform(template)).toBe(expected);
			expect(renderBrandingHtml(template, getBranding(process.env))).toBe(expected);
		} finally {
			vi.unstubAllEnvs();
		}
	});

	it('renders the same template with different deployment values', () => {
		const template = '<title>__BRAND_NAME__</title>';
		expect(renderBrandingHtml(template, getBranding({ BRAND_NAME: 'First' }))).toContain(
			'<title>First</title>',
		);
		expect(renderBrandingHtml(template, getBranding({ BRAND_NAME: 'Second' }))).toContain(
			'<title>Second</title>',
		);
	});

	it('escapes HTML values and rejects invalid colors', () => {
		const branding = getBranding({
			BRAND_NAME: 'A & "B"',
			BRAND_PRIMARY_COLOR: 'red; background: url(x)',
		});
		expect(renderBrandingHtml('<title>__BRAND_NAME__</title>', branding)).toBe(
			'<title>A &#38; &#34;B&#34;</title>',
		);
		expect(branding.primaryColor).toBe('#048ba8');
	});
});
