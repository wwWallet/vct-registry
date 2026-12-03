import { CredentialMetadataSchema, SvgTemplateEntry, TypeMetadata } from 'wallet-common';
import { z } from 'zod';

const mdocDisplayEntry = CredentialMetadataSchema.shape.display.unwrap().element.extend({
	rendering: z
		.object({
			svg_templates: z.array(SvgTemplateEntry.omit({ 'uri#integrity': true })).optional(),
		})
		.optional(),
});

export const MsoMdocTypeMetadata = z
	.object({
		doctype: z.string().nonempty('Doctype cannot be empty'),
		...CredentialMetadataSchema.shape,
		display: z.array(mdocDisplayEntry).optional(),
	})
	.strip() // remove unknown fields but don't error
	.superRefine((val, ctx) => {
		const ids = new Set<string>();
		val.claims?.forEach((c, i) => {
			if (c.svg_id) {
				if (ids.has(c.svg_id)) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: `svg_id "${c.svg_id}" must be unique within the type metadata`,
						path: ['claims', i, 'svg_id'],
					});
				}
				ids.add(c.svg_id);
			}
		});
	});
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
