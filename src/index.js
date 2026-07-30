import './app/common/historyDebugInstall';

import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import './config/i18n';
import './styles/index.css';
import * as swRegistration from './swRegistration';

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
