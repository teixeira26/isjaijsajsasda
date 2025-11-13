import { Font } from '@react-pdf/renderer';

import { BARLOW_FONTS, NUNITO_SANS_FONTS } from '#constants/fonts';

// Create Fonts
export const createBarlowFont = () =>
  Font.register({
    family: 'Barlow',
    fonts: BARLOW_FONTS
  });

export const createNunitoSansFont = () =>
  Font.register({
    family: 'Nunito Sans',
    fonts: NUNITO_SANS_FONTS
  });
