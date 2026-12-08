import { useEffect, useState } from 'react';
import { getDraftMetadataPreview, getMetadataPreview } from './api/client';
import { metadataId } from './types';
import type { TFunction } from 'i18next';
import type { SvgTemplate, TypeMetadata } from './types';

/**
 * Lists the SVG templates of every display entry. The metadata can come from the
 * editor while it is being typed, so values of the wrong type are skipped.
 */
export function previews(metadata?: TypeMetadata): SvgTemplate[] {
	if (!Array.isArray(metadata?.display)) return [];

	return metadata.display.flatMap((item) => {
		if (!item || typeof item !== 'object') return [];
		const templates = item.rendering?.svg_templates;
		if (!Array.isArray(templates)) return [];

		return templates.filter(
			(template) =>
				template && typeof template === 'object' && typeof template.uri === 'string',
		);
	});
}

export function useMetadataPreviews(
	metadata: TypeMetadata | undefined,
	t: TFunction,
	draft = false,
): Array<SvgTemplate & { caption: string }> {
	const templates = previews(metadata);
	const [rendered, setRendered] = useState<{ metadata: TypeMetadata; uri: string } | null>(null);

	useEffect(() => {
		if (!metadata?.display?.length) return;
		const controller = new AbortController();
		const timer = setTimeout(
			() => {
				const request = draft
					? getDraftMetadataPreview(metadata, controller.signal)
					: getMetadataPreview(metadataId(metadata), controller.signal, true);
				void request
					.catch(() => null)
					.then((uri) => {
						if (!controller.signal.aborted && uri) setRendered({ metadata, uri });
					});
			},
			draft ? 300 : 0,
		);
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	}, [metadata, draft]);

	const result = templates.map((template) => ({
		...template,
		caption: [t('preview.svg'), previewCaption(template.properties, t)]
			.filter(Boolean)
			.join(' · '),
	}));
	if (rendered && rendered.metadata === metadata)
		result.push({ uri: rendered.uri, caption: t('preview.display') });
	return result;
}

export function previewCaption(properties: SvgTemplate['properties'], t: TFunction): string {
	const orientation = properties?.orientation;
	const scheme = properties?.color_scheme;
	const contrast = properties?.contrast;
	return [
		orientation === 'portrait'
			? t('preview.portrait')
			: orientation === 'landscape'
				? t('preview.landscape')
				: orientation,
		scheme === 'light' ? t('preview.light') : scheme === 'dark' ? t('preview.dark') : scheme,
		contrast === 'high'
			? t('preview.highContrast')
			: contrast === 'normal'
				? t('preview.normalContrast')
				: contrast === 'low'
					? t('preview.lowContrast')
					: contrast
						? t('preview.contrast', { contrast })
						: undefined,
	]
		.filter(Boolean)
		.join(' · ');
}
