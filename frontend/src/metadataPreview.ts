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
