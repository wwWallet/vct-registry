import { errorMessage, type DisplayError } from '../i18n/errors';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useEffect, useRef, useState } from 'react';
import JSONEditor, { type ValidationError } from 'jsoneditor';
import 'jsoneditor/dist/jsoneditor.css';
import { getMetadataSchema } from '../api/client';
import { metadataId, type MetadataFormat, type TypeMetadata } from '../types';

interface JsonMetadataEditorProps {
	initialValue: TypeMetadata;
	format: MetadataFormat;
	originalIdentifier?: string;
	onChange: (metadata?: TypeMetadata) => void;
	onValidationChange: (errors: string[]) => void;
	onTouched: () => void;
}

function validationMessage(entry: unknown, t: TFunction): string {
	if (!entry || typeof entry !== 'object') return t('editor.validationFailed');
	const candidate = entry as {
		message?: unknown;
		dataPath?: unknown;
		line?: unknown;
		error?: {
			message?: unknown;
			dataPath?: unknown;
			instancePath?: unknown;
		};
	};
	const rawMessage =
		typeof candidate.message === 'string' && candidate.message
			? candidate.message
			: typeof candidate.error?.message === 'string' && candidate.error.message
				? candidate.error.message
				: t('editor.validationFailed');
	// jsoneditor replaces the newlines in parse errors with <br> tags.
	const message = rawMessage.replace(/<br\s*\/?>/gi, '\n');
	const rawPath =
		candidate.error?.instancePath ?? candidate.error?.dataPath ?? candidate.dataPath;
	if (typeof rawPath === 'string' && rawPath) {
		const path = rawPath.replace(/^[./]+/, '').replaceAll('/', '.');
		return `${path}: ${message}`;
	}
	if (typeof candidate.line === 'number')
		return t('editor.line', { line: candidate.line, message });
	return message;
}

export function JsonMetadataEditor({
	initialValue,
	format,
	originalIdentifier,
	onChange,
	onValidationChange,
	onTouched,
}: JsonMetadataEditorProps) {
	const { i18n, t } = useTranslation();
	// Keep the same editor instance across language changes, including its unsaved text.
	const instance = useRef(i18n).current;
	const containerRef = useRef<HTMLDivElement>(null);
	const [setupError, setSetupError] = useState<DisplayError>(null);

	useEffect(() => {
		const container = containerRef.current;
		if (!container) return;
		let disposed = false;
		let editor: JSONEditor | undefined;
		let validationRevision = 0;
		setSetupError(null);
		onChange(undefined);
		onValidationChange([instance.t('editor.validating')]);

		// Publish the initial value and validation result through the same path as typing.
		function reportContent() {
			if (disposed || !editor) return;
			const revision = ++validationRevision;
			onValidationChange([instance.t('editor.validating')]);
			try {
				onChange(editor.get() as TypeMetadata);
			} catch {
				onChange(undefined);
			}
			void editor
				.validate()
				.then((errors) => {
					if (!disposed && revision === validationRevision) {
						onValidationChange(
							errors.map((entry) =>
								validationMessage(entry, instance.t.bind(instance)),
							),
						);
					}
				})
				.catch(() => {
					if (!disposed && revision === validationRevision) {
						onValidationChange([instance.t('editor.cannotValidate')]);
					}
				});
		}

		instance.on('languageChanged', reportContent);

		void getMetadataSchema(format)
			.then((schema) => {
				if (disposed) return;
				editor = new JSONEditor(
					container,
					{
						mode: 'code',
						mainMenuBar: false,
						statusBar: false,
						schema,
						onValidate: (value: TypeMetadata) => {
							const errors: ValidationError[] = [];
							if (
								originalIdentifier &&
								(!value || metadataId(value) !== originalIdentifier)
							) {
								errors.push({
									path: [format === 'mso_mdoc' ? 'doctype' : 'vct'],
									message: instance.t('editor.cannotChangeIdentifier'),
								});
							}
							return errors;
						},
						onChange: () => {
							onTouched();
							reportContent();
						},
					},
					initialValue,
				);
				reportContent();
			})
			.catch((reason: unknown) => {
				if (!disposed) {
					setSetupError(reason instanceof Error ? reason : 'editor.initFailed');
					onValidationChange([instance.t('editor.cannotInitialize')]);
				}
			});

		return () => {
			disposed = true;
			instance.off('languageChanged', reportContent);
			editor?.destroy();
		};
	}, [
		initialValue,
		format,
		onChange,
		onValidationChange,
		onTouched,
		originalIdentifier,
		instance,
	]);

	return (
		<>
			<div
				ref={containerRef}
				className="react-jsoneditor"
				aria-label={t('editor.ariaLabel')}
			/>
			{setupError && (
				<p className="mt-2 mb-0 text-sm text-vct-danger" role="alert">
					{errorMessage(setupError)}
				</p>
			)}
		</>
	);
}
