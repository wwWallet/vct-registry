import { useTranslation } from 'react-i18next';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth';
import { Layout } from './components/Layout';
import { LoadingFallback } from './components/LoadingFallback';
import { RequireAuth } from './components/RequireAuth';
import { HomePage } from './pages/HomePage';
import { MetadataPage } from './pages/MetadataPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { UsagePage } from './pages/UsagePage';
import { useRegistryMetadata } from './useRegistryMetadata';

const MetadataEditorPage = lazy(() =>
	import('./pages/MetadataEditorPage').then((module) => ({
		default: module.MetadataEditorPage,
	})),
);

export default function App() {
	const { t } = useTranslation();
	const { metadata, loading, error, handleMetadataChanged } = useRegistryMetadata();

	return (
		<BrowserRouter>
			<AuthProvider>
				<Routes>
					<Route element={<Layout />}>
						<Route
							index
							element={
								<HomePage metadata={metadata} loading={loading} error={error} />
							}
						/>
						<Route
							path="metadata"
							element={
								<MetadataPage
									metadata={metadata}
									loading={loading}
									error={error}
									onMetadataChanged={handleMetadataChanged}
								/>
							}
						/>
						<Route element={<RequireAuth />}>
							<Route
								path="add"
								element={
									<Suspense
										fallback={<LoadingFallback label={t('editor.loading')} />}
									>
										<MetadataEditorPage
											mode="add"
											onSaved={handleMetadataChanged}
										/>
									</Suspense>
								}
							/>
							<Route
								path="edit"
								element={
									<Suspense
										fallback={<LoadingFallback label={t('editor.loading')} />}
									>
										<MetadataEditorPage
											mode="edit"
											onSaved={handleMetadataChanged}
										/>
									</Suspense>
								}
							/>
						</Route>
						<Route path="usage" element={<UsagePage />} />
						<Route path="*" element={<NotFoundPage />} />
					</Route>
				</Routes>
			</AuthProvider>
		</BrowserRouter>
	);
}
