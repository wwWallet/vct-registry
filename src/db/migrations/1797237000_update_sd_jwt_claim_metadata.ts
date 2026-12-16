import type { Knex } from 'knex';

type Claim = { path: (string | number | null)[]; sd?: string; mandatory?: boolean };

type Rule =
	| [identifier: string, claims: string, field: 'sd', before: string | undefined, after: string]
	| [identifier: string, claims: string, field: 'mandatory', before: true, after: undefined];

const rules: Rule[] = [
	[
		'urn:credential:diploma',
		'given_name family_name title grade graduation_date',
		'sd',
		undefined,
		'always',
	],
	['urn:credential:diploma', 'eqf_level expiry_date', 'sd', undefined, 'never'],
	['urn:eudi:ehic:1', 'jti', 'mandatory', true, undefined],
	['urn:eudi:pda1:1', 'jti', 'mandatory', true, undefined],
	[
		'urn:eudi:pid:1',
		'place_of_birth nationalities.* address age_equal_or_over issuing_authority issuing_country',
		'sd',
		'always',
		'never',
	],
	[
		'urn:eu.europa.ec.eudi:por:1',
		'legal_person_identifier legal_name full_powers eService issuing_authority issuing_country effective_until_date effective_from_date',
		'sd',
		'never',
		'always',
	],
];

export async function up(knex: Knex): Promise<void> {
	for (const identifier of new Set(rules.map(([identifier]) => identifier))) {
		const row = () => knex('type_metadata').where({ identifier, format: 'dc+sd-jwt' });
		const record = await row().forUpdate().first('metadata');
		if (!record) continue;

		const metadata: { claims?: Claim[] } =
			typeof record.metadata === 'string' ? JSON.parse(record.metadata) : record.metadata;
		const original = JSON.stringify(metadata);

		for (const claim of metadata.claims ?? []) {
			const path = JSON.stringify(claim.path);
			const rule = rules.find(
				([id, claims]) =>
					id === identifier &&
					claims
						.split(' ')
						.some(
							(name) =>
								path ===
								JSON.stringify(
									name === 'nationalities.*' ? ['nationalities', null] : [name],
								),
						),
			);
			if (!rule) continue;

			const [, , field, before, after] = rule;
			if (claim[field] === before) Object.assign(claim, { [field]: after });
		}

		const updated = JSON.stringify(metadata);
		if (updated !== original) await row().update({ metadata: updated });
	}
}

export async function down(): Promise<void> {
	// Existing values may already match the backfill, so rollback leaves them in place.
}
