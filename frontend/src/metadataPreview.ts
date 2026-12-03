import { useEffect, useState } from 'react';
import { getDraftMetadataPreview, getMetadataPreview } from './api/client';
import { metadataId } from './types';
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
		caption: ['SVG preview', previewCaption(template.properties)].filter(Boolean).join(' · '),
	}));
	if (rendered && rendered.metadata === metadata)
		result.push({ uri: rendered.uri, caption: 'Display preview' });
	return result;
}

export function previewCaption(properties?: SvgTemplate['properties']): string {
	return [
		properties?.orientation,
		properties?.color_scheme,
		properties?.contrast ? `${properties.contrast} contrast` : undefined,
	]
		.filter(Boolean)
		.join(' · ');
}
