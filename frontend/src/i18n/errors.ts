import type { ParseKeys } from 'i18next';
import { i18n } from './index';

export class LocalizedError extends Error {
	readonly key: ParseKeys;
	readonly values: Record<string, string | number>;
	readonly detail?: string;
	constructor(key: ParseKeys, values: Record<string, string | number> = {}, detail?: string) {
		super();
		this.key = key;
		this.values = values;
		this.detail = detail;
		this.message = this.translate();
	}

	translate(): string {
		const message = i18n.t(this.key, this.values);
		return this.detail ? `${message} ${this.detail}` : message;
	}
}

export type DisplayError = Error | ParseKeys | null;

export function errorMessage(error: DisplayError): string {
	if (error instanceof LocalizedError) return error.translate();
	if (error instanceof Error) return error.message;
	return error ? i18n.t(error) : '';
}
