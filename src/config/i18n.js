import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '../locales/en.json';

const savedLang = (typeof localStorage !== 'undefined' && localStorage.getItem('wc_lang')) || 'en';

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
  },
  lng: savedLang === 'mr' ? 'en' : savedLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

async function ensureLocale(lng) {
  if (!lng || lng === 'en' || i18n.hasResourceBundle(lng, 'translation')) return;
  if (lng === 'mr') {
    const mod = await import('../locales/mr.json');
    i18n.addResourceBundle('mr', 'translation', mod.default || mod, true, true);
  }
}

/** Warm Marathi only when needed (cuts ~187KB from cold boot for English users). */
export async function prepareI18n() {
  if (savedLang === 'mr') {
    await ensureLocale('mr');
    await i18n.changeLanguage('mr');
  }
}

i18n.on('languageChanged', (lng) => {
  try {
    localStorage.setItem('wc_lang', lng);
  } catch {
    /* ignore */
  }
  void ensureLocale(lng);
});

export default i18n;
