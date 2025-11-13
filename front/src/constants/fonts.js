import {
  BarlowThin,
  BarlowExtraLight,
  BarlowLight,
  BarlowRegular,
  BarlowMedium,
  BarlowSemiBold,
  BarlowBold,
  BarlowExtraBold,
  BarlowBlack
} from '#assets/fonts/barlow';
import {
  NunitoSansBlack,
  NunitoSansBold,
  NunitoSansExtraBold,
  NunitoSansExtraLight,
  NunitoSansLight,
  NunitoSansRegular,
  NunitoSansSemiBold
} from '#assets/fonts/nunitoSans';

export const BARLOW_FONTS = [
  { src: BarlowThin, fontWeight: 100 },
  { src: BarlowExtraLight, fontWeight: 200 },
  { src: BarlowLight, fontWeight: 300 },
  { src: BarlowRegular, fontWeight: 400 },
  { src: BarlowMedium, fontWeight: 500 },
  { src: BarlowSemiBold, fontWeight: 600 },
  { src: BarlowBold, fontWeight: 700 },
  { src: BarlowExtraBold, fontWeight: 800 },
  { src: BarlowBlack, fontWeight: 900 }
];

export const NUNITO_SANS_FONTS = [
  { src: NunitoSansExtraLight, fontWeight: 200 },
  { src: NunitoSansLight, fontWeight: 300 },
  { src: NunitoSansRegular, fontWeight: 400 },
  { src: NunitoSansSemiBold, fontWeight: 600 },
  { src: NunitoSansBold, fontWeight: 700 },
  { src: NunitoSansExtraBold, fontWeight: 800 },
  { src: NunitoSansBlack, fontWeight: 900 }
];
