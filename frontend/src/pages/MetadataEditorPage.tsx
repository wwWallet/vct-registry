import { errorMessage, type DisplayError } from '../i18n/errors';
import { useTranslation } from 'react-i18next';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { createMetadata, getMetadataEntry, updateMetadata } from '../api/client';
import { useAuth } from '../auth';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { JsonMetadataEditor } from '../components/JsonMetadataEditor';
import { useMetadataPreviews } from '../metadataPreview';
import {
	metadataName,
	metadataId,
	metadataSelector,
	type MetadataFormat,
	type TypeMetadata,
} from '../types';
import { buttonClass, cardClass, feedbackClass } from '../ui';
import { addMetadataUriIntegrity } from '../uriIntegrity';

const emptyMetadata: Record<MetadataFormat, TypeMetadata> = {
	'dc+sd-jwt': {
		vct: '',
		name: '',
		display: [{ name: 'Example Credential', locale: 'en-US' }],
		claims: [{ path: ['vct'], mandatory: true, sd: 'never' }],
	},
	mso_mdoc: {
		doctype: '',
		display: [{ name: 'Example Document', locale: 'en-US' }],
		claims: [
			{
				path: ['org.example.document', 'family_name'],
				display: [{ name: 'Family Name', locale: 'en-US' }],
			},
		],
	},
};

const formatControlClass =
	'h-11 w-full max-w-72 rounded-lg border border-[var(--vct-border)] bg-white px-3 text-[.9rem] font-normal text-[var(--vct-text)]';

const editorStat =
	'flex flex-col gap-1 border-b border-[var(--vct-border)] pb-2.5 last:border-0 last:pb-0';

interface MetadataEditorPageProps {
	mode: 'add' | 'edit';
	onSaved: () => Promise<void>;
}

function text(value: unknown, fallback: string) {
	return typeof value === 'string' && value ? value : fallback;
}

export function MetadataEditorPage({ mode, onSaved }: MetadataEditorPageProps) {
	const { t } = useTranslation();
	const { handleAuthError } = useAuth();
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const originalIdentifier = mode === 'edit' ? metadataSelector(searchParams) : '';
	const [format, setFormat] = useState<MetadataFormat>('dc+sd-jwt');
	const editorTouched = useRef(false);
	const [document, setDocument] = useState<TypeMetadata | undefined>(undefined);
	const [editorInitialValue, setEditorInitialValue] = useState<TypeMetadata>(
		emptyMetadata['dc+sd-jwt'],
	);
	const [validationErrors, setValidationErrors] = useState<string[]>([]);
	const [editorRevision, setEditorRevision] = useState(0);
	const [loadingEntry, setLoadingEntry] = useState(mode === 'edit');
	const [entryLoaded, setEntryLoaded] = useState(false);
	const [loadError, setLoadError] = useState<DisplayError>(null);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<DisplayError>(null);

	useEffect(() => {
		editorTouched.current = false;
		if (mode !== 'edit') return;
		if (!originalIdentifier) {
			setLoadingEntry(false);
			return;
		}

		const controller = new AbortController();
		setDocument(undefined);
		setEntryLoaded(false);
		setLoadingEntry(true);
		setLoadError(null);

		void getMetadataEntry(originalIdentifier, controller.signal)
			.then((entry) => {
				if (controller.signal.aborted) return;
				setFormat(entry.format);
				setDocument(entry.metadata);
				setEditorInitialValue(entry.metadata);
				setEditorRevision((revision) => revision + 1);
				setEntryLoaded(true);
			})
			.catch((reason: unknown) => {
				if (!controller.signal.aborted) {
					setLoadError(reason instanceof Error ? reason : 'errors.load');
				}
			})
			.finally(() => {
				if (!controller.signal.aborted) setLoadingEntry(false);
			});

		return () => controller.abort();
	}, [mode, originalIdentifier]);

	const handleEditorChange = useCallback((metadata?: TypeMetadata) => {
		setDocument(metadata);
	}, []);
	const handleValidationChange = useCallback((errors: string[]) => {
		setValidationErrors(errors);
	}, []);
	const handleEditorTouched = useCallback(() => {
		editorTouched.current = true;
	}, []);

	function handleCancel(event: React.MouseEvent<HTMLAnchorElement>) {
		if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0)
			return;
		if (editorTouched.current && !window.confirm(t('editor.discard'))) event.preventDefault();
	}

	const title = mode === 'add' ? t('editor.create') : t('editor.edit');
	const previewList = useMetadataPreviews(document, t, true);
	const documentVct = text(document && metadataId(document), t('common.notDefined'));
	const documentName = text(document && metadataName(document), t('common.notDefined'));
	const documentDescription = text(document?.description, t('common.noDescription'));
	const previewAlt = text(
		document && metadataName(document),
		text(document && metadataId(document), t('nav.metadata')),
	);

	async function handleSubmit(event: React.FormEvent) {
		event.preventDefault();
		setError(null);

		if (!document || validationErrors.length) {
			setError('editor.fixJson');
			return;
		}
		if (typeof metadataId(document) !== 'string' || !metadataId(document).trim()) {
			setError('editor.identifierRequired');
			return;
		}
		if (mode === 'edit' && metadataId(document) !== originalIdentifier) {
			setError('editor.identifierLocked');
			return;
		}

		let confirmation = mode === 'add' ? t('editor.confirmCreate') : t('editor.confirmEdit');
		if (format === 'dc+sd-jwt') {
			confirmation += ` ${t('editor.confirmIntegrity')}`;
		}
		if (!window.confirm(confirmation)) return;

		setSaving(true);
		try {
			const prepared = await addMetadataUriIntegrity(document);
			if (mode === 'add') await createMetadata(prepared);
			else await updateMetadata(originalIdentifier, prepared);
			await onSaved();
			navigate(
				`/metadata?identifier=${encodeURIComponent(metadataId(prepared))}&status=${mode === 'add' ? 'created' : 'updated'}`,
			);
		} catch (reason) {
			if (!handleAuthError(reason)) {
				setError(reason instanceof Error ? reason : 'errors.save');
			}
		} finally {
			setSaving(false);
		}
	}

	if (mode === 'edit' && loadingEntry) {
		return (
			<>
				<Breadcrumbs
					current={title}
					parent={{ label: t('nav.metadata'), to: '/metadata' }}
				/>
				<div className="text-center text-sm text-[var(--vct-text-muted)]">
					{t('common.loadingMetadata')}
				</div>
			</>
		);
	}

	if (mode === 'edit' && (loadError || !entryLoaded)) {
		return (
			<>
				<Breadcrumbs
					current={title}
					parent={{ label: t('nav.metadata'), to: '/metadata' }}
				/>
				<section className={`${cardClass} mx-auto max-w-150 p-6 text-center`}>
					<h2 className="m-0 text-xl font-bold">
						{loadError ? t('editor.loadFailed') : t('editor.notFound')}
					</h2>
					<p className="mt-2 mb-4 text-sm text-[var(--vct-text-muted)]">
						{errorMessage(loadError) || t('editor.selectEntry')}
					</p>
					<Link className={buttonClass('secondary')} to="/metadata">
						{t('editor.return')}
					</Link>
				</section>
			</>
		);
	}

	return (
		<>
			<Breadcrumbs current={title} parent={{ label: t('nav.metadata'), to: '/metadata' }} />
			<section className="page-shell flex flex-col gap-4.5">
				<div className="page-header text-center">
					<h2 className="m-0 text-[1.6rem] leading-[1.1] font-bold">
						{mode === 'add'
							? t('editor.createTitle')
							: t('editor.editTitle', {
									credential: text(editorInitialValue.name, originalIdentifier),
								})}
					</h2>
					<p className="mx-auto mt-2.5 max-w-[60ch] text-[.95rem] leading-[1.5] text-[var(--vct-text-muted)]">
						{mode === 'add'
							? t('editor.createDescription')
							: t('editor.editDescription')}
					</p>
				</div>

				<div className="grid grid-cols-[minmax(280px,360px)_minmax(0,1fr)] items-start gap-4 max-[860px]:grid-cols-1">
					<aside className={`${cardClass} p-4.5`}>
						<div className="mb-3.5">
							<h3 className="m-0 mb-1.5 text-base leading-[normal] font-bold">
								{t('common.details')}
							</h3>
							<p className="m-0 text-[.88rem] text-[var(--vct-text-muted)]">
								{mode === 'add'
									? t('editor.createDetails')
									: t('editor.editDetails')}
							</p>
						</div>
						<div className="grid gap-2.5">
							<div className={editorStat}>
								<p className="m-0 text-[.74rem] font-bold tracking-[.05em] text-[var(--vct-text-muted)] uppercase">
									{t('common.identifier')}
								</p>
								<code className="mt-1 block w-fit max-w-full break-all rounded-sm bg-[var(--vct-accent-soft)] px-1 py-0.5 text-[.8rem]">
									{documentVct}
								</code>
							</div>
							<div className={editorStat}>
								<p className="m-0 text-[.74rem] font-bold tracking-[.05em] text-[var(--vct-text-muted)] uppercase">
									{t('common.name')}
								</p>
								<p className="mt-1 mb-0 text-sm font-semibold">{documentName}</p>
							</div>
							<div className={editorStat}>
								<p className="m-0 text-[.74rem] font-bold tracking-[.05em] text-[var(--vct-text-muted)] uppercase">
									{t('common.preview')}
								</p>
								{previewList.length ? (
									<div className="mt-2 grid gap-3">
										{previewList.map((preview) => {
											const caption = preview.caption;
											return (
												<figure
													className="m-0"
													key={`${preview.uri}-${caption}`}
												>
													<img
														className="block h-auto w-full max-w-60 rounded-[10px] border border-[var(--vct-border)] bg-[#f3f8fa]"
														src={preview.uri}
														alt={t('common.previewAlt', {
															credential: previewAlt,
														})}
													/>
													{caption && (
														<figcaption className="mt-1.5 text-[.78rem] text-gray-500 capitalize">
															{caption}
														</figcaption>
													)}
												</figure>
											);
										})}
									</div>
								) : (
									<p className="mt-1 mb-0 text-sm text-[var(--vct-text-muted)]">
										{t('common.noPreview')}
									</p>
								)}
							</div>
							<div className={editorStat}>
								<p className="m-0 text-[.74rem] font-bold tracking-[.05em] text-[var(--vct-text-muted)] uppercase">
									{t('common.description')}
								</p>
								<p className="mt-1 mb-0 text-sm leading-[1.45] font-medium text-[var(--vct-text)]">
									{documentDescription}
								</p>
							</div>
						</div>
					</aside>

					<form
						className={`${cardClass} min-w-0 p-4.5`}
						onSubmit={(event) => void handleSubmit(event)}
					>
						<div className="mb-3.5 flex flex-wrap items-start justify-between gap-3">
							<div>
								<h3 className="m-0 text-base leading-[normal] font-bold">
									{t('editor.json')}
								</h3>
								<p className="mt-1.5 mb-0 text-[.88rem] text-[var(--vct-text-muted)]">
									{mode === 'add'
										? t('editor.createJsonHelp')
										: t('editor.editJsonHelp')}
								</p>
							</div>
						</div>
						{format === 'dc+sd-jwt' && (
							<div className={feedbackClass.info}>{t('editor.integrityInfo')}</div>
						)}
						<label className="my-4 flex flex-col items-start gap-2 text-[.85rem] font-semibold">
							{t('editor.format')}{' '}
							{mode === 'add' ? (
								<select
									aria-label={t('editor.format')}
									className={`${formatControlClass} cursor-pointer outline-none transition-[border-color,box-shadow] hover:border-[var(--vct-border-strong)] focus:border-vct-accent focus:ring-3 focus:ring-[var(--vct-accent-ring)]`}
									value={format}
									onChange={(event) => {
										if (
											editorTouched.current &&
											!window.confirm(t('editor.changeFormat'))
										)
											return;
										editorTouched.current = false;
										setFormat(event.target.value as MetadataFormat);
									}}
								>
									<option value="dc+sd-jwt">dc+sd-jwt</option>
									<option value="mso_mdoc">mso_mdoc</option>
								</select>
							) : (
								<span className={`${formatControlClass} inline-flex items-center`}>
									{format}
								</span>
							)}
						</label>
						<JsonMetadataEditor
							key={`${mode}-${originalIdentifier}-${editorRevision}`}
							format={format}
							initialValue={
								mode === 'add' ? emptyMetadata[format] : editorInitialValue
							}
							originalIdentifier={mode === 'edit' ? originalIdentifier : undefined}
							onChange={handleEditorChange}
							onValidationChange={handleValidationChange}
							onTouched={handleEditorTouched}
						/>
						{validationErrors.length > 0 && (
							<div className={`${feedbackClass.error} mt-2`} role="status">
								<p className="m-0 text-[.85rem] font-semibold">
									{t('editor.validationErrors', {
										count: validationErrors.length,
									})}
								</p>
								<ul className="mt-1.5 mb-0 list-disc space-y-1 pl-5 text-[.82rem]">
									{validationErrors.map((message, index) => (
										<li
											key={`${message}-${index}`}
											className="whitespace-pre-line"
										>
											{message}
										</li>
									))}
								</ul>
							</div>
						)}

						{error && (
							<p className={feedbackClass.error} role="alert">
								{errorMessage(error)}
							</p>
						)}

						<div className="mt-3 flex items-stretch gap-2 max-[520px]:flex-col">
							<Link
								className={buttonClass('secondary', 'flex-1')}
								onClick={handleCancel}
								to={
									originalIdentifier
										? `/metadata?identifier=${encodeURIComponent(originalIdentifier)}`
										: '/metadata'
								}
							>
								{t('common.cancel')}
							</Link>
							<button
								type="submit"
								className={buttonClass('primary', 'flex-3')}
								disabled={saving || !document || validationErrors.length > 0}
							>
								{saving
									? t('editor.saving')
									: mode === 'add'
										? t('editor.create')
										: t('editor.submit')}
							</button>
						</div>
					</form>
				</div>
			</section>
		</>
	);
}
