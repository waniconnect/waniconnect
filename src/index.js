import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { prepareI18n } from './config/i18n';
import { initSeoAnalytics } from './config/seoAnalytics';
import './styles/index.css';
import * as swRegistration from './swRegistration';

async function boot() {
  await prepareI18n();
  initSeoAnalytics();
  const root = createRoot(document.getElementById('root'));
  root.render(<App />);

  swRegistration.register({
    onUpdate: (registration) => {
      const event = new CustomEvent('swUpdate', { detail: registration });
      window.dispatchEvent(event);
    },
    onSuccess: () => {
      console.log('WaniConnect is ready for offline use.');
    },
  });
}

void boot();
