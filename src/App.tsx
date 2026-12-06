import { useCallback, useRef } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { CookieConsentProvider } from './hooks/useCookieConsent';
import { DownloadCounterProvider } from './hooks/useDownloadCounter';
import { ToastProvider } from './hooks/useToast';
import { Layout } from './components/layout/Layout';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { FeaturesPage } from './pages/FeaturesPage';
import { DownloadPage } from './pages/DownloadPage';
import { ContactPage } from './pages/ContactPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  const openPlayStorePopupRef = useRef<() => void>(() => {});

  const handleRegisterPopupTrigger = useCallback((openFn: () => void) => {
    openPlayStorePopupRef.current = openFn;
  }, []);

  const triggerPlayStorePopup = useCallback(() => {
    openPlayStorePopupRef.current();
  }, []);

  return (
    <ToastProvider>
      <CookieConsentProvider>
        <DownloadCounterProvider>
          <BrowserRouter>
            <Layout onRegisterPopupTrigger={handleRegisterPopupTrigger}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/features" element={<FeaturesPage />} />
                <Route
                  path="/download"
                  element={<DownloadPage onOpenPlayStorePopup={triggerPlayStorePopup} />}
                />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Layout>
          </BrowserRouter>
        </DownloadCounterProvider>
      </CookieConsentProvider>
    </ToastProvider>
  );
}

export default App;
