import { useTranslation } from 'react-i18next';
import { buttonClass } from '../ui';
import { defaultLocale, isLocale, locales, supportedLocales } from '../i18n/index';

export function LanguageSelector() {
	const { i18n, t } = useTranslation();
	const locale = isLocale(i18n.resolvedLanguage) ? i18n.resolvedLanguage : defaultLocale;

	return (
		<div
			className={buttonClass(
				'secondary',
				'group relative shrink-0 hover:-translate-y-px focus-within:ring-3 focus-within:ring-[var(--vct-accent-ring)] max-[520px]:min-h-9.5 max-[520px]:gap-1.5 max-[520px]:px-2.5',
			)}
		>
			{/* The native select covers the visual label, preserving the platform picker. */}
			<select
				aria-label={t('language.label')}
				title={`${t('language.label')}: ${locales[locale].label}`}
				value={locale}
				onChange={(event) => {
					if (isLocale(event.target.value)) void i18n.changeLanguage(event.target.value);
				}}
				className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
			>
				{supportedLocales.map((language) => (
					<option key={language} value={language} lang={language}>
						{locales[language].label}
					</option>
				))}
			</select>
			<svg
				className="size-4 shrink-0 max-[520px]:hidden"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.6"
				strokeLinecap="round"
				strokeLinejoin="round"
				aria-hidden="true"
			>
				<circle cx="12" cy="12" r="9" />
				<path d="M3 12h18M12 3a18 18 0 0 1 0 18 18 18 0 0 1 0-18Z" />
			</svg>
			<span className="tracking-wide" lang={locale} aria-hidden="true">
				{locales[locale].shortLabel}
			</span>
			<svg
				className="size-3.5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100"
				viewBox="0 0 16 16"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.5"
				strokeLinecap="round"
				strokeLinejoin="round"
				aria-hidden="true"
			>
				<path d="m4 6 4 4 4-4" />
			</svg>
		</div>
	);
}
