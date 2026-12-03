import { LocalizedError } from '../i18n/errors';
import { metadataId, metadataFormat } from '../types';
import type { AuthState, TypeMetadata, MetadataFormat, MetadataEntry } from '../types';

const apiErrorKeys = {
	missing_identifier: 'errors.missingIdentifier',
	invalid_identifier: 'errors.invalidIdentifier',
	unknown_identifier: 'errors.unknownIdentifier',
	invalid_format: 'errors.invalidFormat',
	identifier_already_exists: 'errors.identifierExists',
	missing_metadata: 'errors.missingMetadata',
	invalid_metadata: 'errors.invalidMetadata',
	identifier_mismatch: 'errors.identifierMismatch',
	uri_integrity_mismatch: 'errors.integrityMismatch',
	metadata_too_large: 'errors.metadataTooLarge',
	creation_failed: 'errors.creationFailed',
	immutable_format: 'errors.immutableFormat',
	multiple_metadata_updated: 'errors.multipleUpdated',
	multiple_metadata_deleted: 'errors.multipleDeleted',
	preview_generation_failed: 'errors.previewFailed',
	conflicting_query: 'errors.conflictingQuery',
} as const;

class RequestError extends LocalizedError {
	readonly status: number;

	constructor(message: string | undefined, status: number, code?: string) {
		const key =
			code && Object.hasOwn(apiErrorKeys, code)
				? apiErrorKeys[code as keyof typeof apiErrorKeys]
				: 'errors.requestFailed';
		// Keep server diagnostics for validation/integrity errors and unknown failures.
		const detail =
			key === 'errors.requestFailed' ||
			[
				'invalid_metadata',
				'uri_integrity_mismatch',
				'metadata_too_large',
				'preview_generation_failed',
			].includes(code ?? '')
				? message
				: undefined;
		super(key, { status }, detail);
		this.status = status;
	}
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
	const response = await fetch(url, { credentials: 'include', ...init });
	if (!response.ok) {
		const body = await response.json().catch(() => null);
		throw new RequestError(
			typeof body?.message === 'string' ? body.message : undefined,
			response.status,
			typeof body?.error === 'string' ? body.error : undefined,
		);
	}
	return response.json() as Promise<T>;
}

export function isUnauthorizedError(reason: unknown): boolean {
	return reason instanceof RequestError && reason.status === 401;
}

export function getAllMetadata(): Promise<TypeMetadata[]> {
	return requestJson('/type-metadata/all');
}

export function getMetadata(identifier: string, signal?: AbortSignal): Promise<TypeMetadata> {
	return requestJson(`/type-metadata?identifier=${encodeURIComponent(identifier)}`, { signal });
}

export async function getMetadataPreview(
	identifier: string,
	signal?: AbortSignal,
	skipSvgTemplates = false,
) {
	const preview = await requestJson<{ dataUri: string | null }>(
		`/api/type-metadata-preview?identifier=${encodeURIComponent(identifier)}${skipSvgTemplates ? '&skipSvgTemplates=true' : ''}`,
		{ signal },
	);
	return preview.dataUri;
}

export async function getDraftMetadataPreview(metadata: TypeMetadata, signal: AbortSignal) {
	const preview = await requestJson<{ dataUri: string | null }>('/api/type-metadata/preview', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ metadata, skipSvgTemplates: true }),
		signal,
	});
	return preview.dataUri;
}

export function getMetadataSchema(format: MetadataFormat = 'dc+sd-jwt'): Promise<object> {
	return requestJson<object>(`/type-metadata/schema/${encodeURIComponent(format)}`);
}

export function getAuthState(): Promise<AuthState> {
	return requestJson<{ username?: string }>('/auth')
		.then((body) => ({ loggedIn: true, username: body.username ?? '' }))
		.catch(() => ({ loggedIn: false, username: '' }));
}

export async function login(username: string, password: string): Promise<AuthState> {
	const response = await fetch('/auth/login', {
		credentials: 'include',
		headers: {
			Authorization: `Basic ${btoa(`${username}:${password}`)}`,
			'X-Requested-With': 'XMLHttpRequest',
		},
	});

	if (!response.ok) {
		throw new LocalizedError('auth.invalidCredentials');
	}

	const auth = await getAuthState();
	if (!auth.loggedIn) {
		throw new LocalizedError('auth.sessionFailed');
	}
	return auth;
}

export async function logout(): Promise<void> {
	const response = await fetch('/auth/logout', { credentials: 'include' });
	if (!response.ok) {
		throw new LocalizedError('auth.logoutRetry');
	}
}

function mutationRequest<T>(url: string, body: unknown): Promise<T> {
	return requestJson<T>(url, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
	});
}

export function createMetadata(metadata: TypeMetadata): Promise<{ message: string }> {
	return mutationRequest('/api/type-metadata/create', {
		identifier: metadataId(metadata),
		format: metadataFormat(metadata),
		metadata,
	});
}

export function updateMetadata(
	identifier: string,
	metadata: TypeMetadata,
): Promise<{ message: string }> {
	return mutationRequest('/api/type-metadata/edit', { identifier, metadata });
}

export function deleteMetadata(identifier: string): Promise<{ message: string }> {
	return mutationRequest('/api/type-metadata/delete', { identifier });
}

export function getMetadataEntry(identifier: string, signal?: AbortSignal): Promise<MetadataEntry> {
	return requestJson(`/api/type-metadata/entry?identifier=${encodeURIComponent(identifier)}`, {
		signal,
	});
}
