import { MsoMdocCredentialMetadataSchema, TypeMetadata } from 'wallet-common';
import { z } from 'zod';

export const MsoMdocTypeMetadata = MsoMdocCredentialMetadataSchema.safeExtend({
	doctype: z.string().nonempty('Doctype cannot be empty'),
}).strip(); // remove unknown fields but don't error
/** ---------- Exported Types ---------- */
export type MsoMdocTypeMetadata = z.infer<typeof MsoMdocTypeMetadata>;

export type RegistryMetadata = TypeMetadata | MsoMdocTypeMetadata;
export type MetadataFormat = 'dc+sd-jwt' | 'mso_mdoc';

export function getMetadataId(metadata: RegistryMetadata): string {
	return 'vct' in metadata ? metadata.vct : metadata.doctype;
}

export function parseMetadataFormat(value: unknown): MetadataFormat | undefined {
	switch (value) {
		case 'dc_sd_jwt':
		case 'dc+sd-jwt':
			return 'dc+sd-jwt';
		case 'mso_mdoc':
			return 'mso_mdoc';
		default:
			return undefined;
	}
}
