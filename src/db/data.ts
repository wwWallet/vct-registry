import { diplomaMetadata } from './initialMetadata/diploma';
import { ehicMetadata } from './initialMetadata/ehic';
import { pda1Metadata } from './initialMetadata/pda1';
import { pidMetadata } from './initialMetadata/pid';
import { pidMdocMetadata } from './initialMetadata/pidMdoc';
import { porMetadata } from './initialMetadata/por';

export const initialDbContent = [
	{
		urn: diplomaMetadata.vct,
		metadata: diplomaMetadata,
	},
	{
		urn: ehicMetadata.vct,
		metadata: ehicMetadata,
	},
	{
		urn: pda1Metadata.vct,
		metadata: pda1Metadata,
	},
	{
		urn: pidMetadata.vct,
		metadata: pidMetadata,
	},
	{
		urn: porMetadata.vct,
		metadata: porMetadata,
	},
];

export const additionalMetadata = {
	pidMdoc: {
		urn: pidMdocMetadata.doctype,
		metadata: pidMdocMetadata,
	},
};
