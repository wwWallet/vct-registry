import { Knex } from 'knex';
import { additionalMetadata, initialDbContent } from '../data';

export async function seed(knex: Knex): Promise<void> {
	// Deletes ALL existing entries to prevent duplicates during testing
	await knex('type_metadata').del();

	// Inserts seed entries
	const seedEntries = [...initialDbContent, ...Object.values(additionalMetadata)];

	for (const entry of seedEntries) {
		await knex('type_metadata').insert({
			identifier: entry.urn,
			metadata: entry.metadata,
			format: 'doctype' in entry.metadata ? 'mso_mdoc' : 'dc+sd-jwt',
		});
	}
}
