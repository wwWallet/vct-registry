import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { createRequire } from 'node:module';

const { getBranding, renderBrandingHtml } = createRequire(import.meta.url)(
	'../src/brandingHtml.ts',
) as typeof import('../src/brandingHtml.ts');

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, path.resolve(import.meta.dirname, '..'), '');
	const backendUrl = env.URL || 'http://localhost:8097';
	const branding = getBranding(env);

	return {
		root: import.meta.dirname,
		base: '/',
		plugins: [
			react(),
			tailwindcss(),
			{
				name: 'registry-branding',
				apply: 'serve',
				transformIndexHtml: (html: string) => renderBrandingHtml(html, branding),
			},
		],
		build: {
			outDir: '../dist/public/react',
			emptyOutDir: true,
		},
		server: {
			port: 8098,
			strictPort: true,
			proxy: {
				'/api': backendUrl,
				'/auth': backendUrl,
				'/type-metadata': backendUrl,
				'/vct': backendUrl,
			},
		},
	};
});
