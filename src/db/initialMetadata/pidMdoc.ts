import { config } from '../../../config';
import type { MsoMdocTypeMetadata } from '../../schemas/metadata';

export const pidMdocMetadata: MsoMdocTypeMetadata = {
	doctype: 'eu.europa.ec.eudi.pid.1',
	display: [
		{
			name: 'PID mDoc',
			description: 'Person Identification Data',
			background_image: {
				uri: config.url + '/images/background-image.png',
			},
			background_color: '#4CC3DD',
			text_color: '#000000',
			locale: 'en-US',
		},
	],
	claims: [
		{
			path: ['eu.europa.ec.eudi.pid.1', 'family_name'],
			mandatory: true,
			display: [
				{
					name: 'Family Name',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'given_name'],
			mandatory: true,
			display: [
				{
					name: 'Given Name(s)',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'birth_date'],
			mandatory: true,
			display: [
				{
					name: 'Birth Date',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'place_of_birth'],
			mandatory: true,
			display: [
				{
					name: 'Birth Place',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'place_of_birth', 'locality'],
			mandatory: true,
			display: [
				{
					name: 'Locality',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'place_of_birth', 'region'],
			mandatory: true,
			display: [
				{
					name: 'Region',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'place_of_birth', 'country'],
			mandatory: true,
			display: [
				{
					name: 'Country',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'nationality'],
			mandatory: true,
			display: [
				{
					name: 'Nationalities',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'nationality', null],
			mandatory: true,
			display: [
				{
					name: 'Nationality',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'resident_address'],
			mandatory: false,
			display: [
				{
					name: 'Resident Address',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'resident_country'],
			mandatory: false,
			display: [
				{
					name: 'Resident Country',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'resident_state'],
			mandatory: false,
			display: [
				{
					name: 'Resident State',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'resident_city'],
			mandatory: false,
			display: [
				{
					name: 'Resident City',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'resident_postal_code'],
			mandatory: false,
			display: [
				{
					name: 'Resident Postal Code',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'resident_street'],
			mandatory: false,
			display: [
				{
					name: 'Resident Street',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'resident_house_number'],
			mandatory: false,
			display: [
				{
					name: 'Resident House Number',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'personal_administrative_number'],
			mandatory: false,
			display: [
				{
					name: 'Personal Administrative Number',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'portrait'],
			mandatory: false,
			display: [
				{
					name: 'Portrait Image',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'family_name_birth'],
			mandatory: false,
			display: [
				{
					name: 'Birth Family Name(s)',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'given_name_birth'],
			mandatory: false,
			display: [
				{
					name: 'Birth Given Name(s)',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'sex'],
			mandatory: false,
			display: [
				{
					name: 'Sex',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'email_address'],
			mandatory: false,
			display: [
				{
					name: 'Email Address',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'mobile_phone_number'],
			mandatory: false,
			display: [
				{
					name: 'Mobile Phone Number',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'expiry_date'],
			mandatory: true,
			display: [
				{
					name: 'Expiry Date',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'issuing_authority'],
			mandatory: true,
			display: [
				{
					name: 'Issuance Authority',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'issuing_country'],
			mandatory: true,
			display: [
				{
					name: 'Issuing Country',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'document_number'],
			mandatory: false,
			display: [
				{
					name: 'Document Number',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'issuing_jurisdiction'],
			mandatory: false,
			display: [
				{
					name: 'Issuing Jurisdiction',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'issuance_date'],
			mandatory: false,
			display: [
				{
					name: 'Issuance Date',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'age_over_18'],
			mandatory: false,
			display: [
				{
					name: 'Age Over 18',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'age_in_years'],
			mandatory: false,
			display: [
				{
					name: 'Age in Years',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'age_birth_year'],
			mandatory: false,
			display: [
				{
					name: 'Age Year of Birth',
					locale: 'en-US',
				},
			],
		},
		{
			path: ['eu.europa.ec.eudi.pid.1', 'trust_anchor'],
			mandatory: false,
			display: [
				{
					name: 'Trust Anchor',
					locale: 'en-US',
				},
			],
		},
	],
};
