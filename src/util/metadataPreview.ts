import {
	CredentialRenderingService,
	CustomCredentialSvg,
	dataUriResolver,
	defaultHttpClient,
} from 'wallet-common';
import type { SvgTemplateProperties } from 'wallet-common';
import type { RegistryMetadata } from '../schemas/metadata';

const customRenderer = CustomCredentialSvg({ httpClient: defaultHttpClient });
const sdJwtVcRenderer = CredentialRenderingService();

const DEFAULT_LANGS = ['en-US'];

export type MetadataPreviewOptions = {
	preferredLangs?: string[];
	skipSvgTemplates?: boolean;
	preferredProperties?: SvgTemplateProperties;
};

function createMetadataPreviewResolver(metadata: RegistryMetadata, skipSvgTemplates = false) {
	return dataUriResolver({
		httpClient: defaultHttpClient,
		sdJwtVcRenderer: skipSvgTemplates ? undefined : sdJwtVcRenderer,
		customRenderer,
		...('doctype' in metadata
			? { issuerDisplayArray: metadata.display }
			: { credentialDisplayArray: metadata.display }),
	});
}

export async function getMetadataPreviewDataUri(
	metadata: RegistryMetadata,
	options: MetadataPreviewOptions = {},
): Promise<string | null> {
	const resolve = createMetadataPreviewResolver(metadata, options.skipSvgTemplates);

	return resolve(undefined, options.preferredLangs ?? DEFAULT_LANGS, options.preferredProperties);
}
