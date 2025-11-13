import { init } from 'i18next';

init({
  lng: process.env.TRANSLATION_COUNTRY,
  initImmediate: false,
  fallbackLng: 'es'
});
