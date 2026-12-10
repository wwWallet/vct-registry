import express, { type Express, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { branding } from '../config';
import { renderBrandingHtml } from './brandingHtml.cjs';

export function registerReactFrontend(targetApp: Express, publicPath: string): boolean {
	const reactPath = path.join(publicPath, 'react');
	const reactIndexPath = path.join(reactPath, 'index.html');
	if (!fs.existsSync(reactIndexPath)) return false;
	// Read on every request so a rebuilt frontend is picked up without a restart.
	const sendIndex = async (_req: Request, res: Response) => {
		const html = await fs.promises.readFile(reactIndexPath, 'utf8');
		res.setHeader('Cache-Control', 'no-store');
		res.type('html');
		res.send(renderBrandingHtml(html, branding));
	};

	targetApp.use(
		'/assets',
		express.static(path.join(reactPath, 'assets'), {
			maxAge: '1y',
			immutable: true,
		}),
	);
	targetApp.get('/index.html', sendIndex);
	targetApp.use('/images', express.static(path.join(reactPath, 'images'), { index: false }));

	targetApp.use((req, res, next) => {
		const backendPath = ['/api', '/auth', '/type-metadata', '/vct', '/images', '/assets'].some(
			(prefix) => req.path === prefix || req.path.startsWith(`${prefix}/`),
		);
		const pageRequest = req.method === 'GET' || req.method === 'HEAD';
		if (!pageRequest || backendPath || !req.accepts('html')) return next();

		return sendIndex(req, res);
	});

	return true;
}
