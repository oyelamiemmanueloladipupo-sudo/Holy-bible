import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import './index.css';

// Only register Service Worker on web/PWA — skip inside native Capacitor Android APK
// so bundled assets inside android/app/src/main/assets/public never conflict with SW cache.
const isNativeCapacitor =
  typeof window !== 'undefined' &&
  Boolean(
    (window as {Capacitor?: {isNativePlatform?: () => boolean}}).Capacitor?.isNativePlatform?.()
  );

if (!isNativeCapacitor && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  try {
    registerSW({immediate: true});
  } catch {
    // ignore SW registration failures on restricted browsers
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
