import type { Knex } from 'knex';
import { additionalMetadata } from '../data';

const { urn: identifier, metadata } = additionalMetadata.pidMdoc;

export async function up(knex: Knex): Promise<void> {
	await knex('type_metadata')
		.insert({
			identifier,
			format: 'mso_mdoc',
			metadata: JSON.stringify(metadata),
		})
		.onConflict('identifier')
		.merge(['identifier']);
}

export async function down(knex: Knex): Promise<void> {
	await knex('type_metadata').where({ identifier, format: 'mso_mdoc' }).del();
}
