import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegisteredSW() {
      // Service worker active for offline caching and PWA installability
    },
    onRegisterError() {
      // Gracefully continue in environments where SW registration is blocked
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
