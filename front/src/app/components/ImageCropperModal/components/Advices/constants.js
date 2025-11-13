import i18next from 'i18next';

import { ReactComponent as LightBulbIcon } from '#assets/light-bulb.svg';
import { ReactComponent as LoadFileIcon } from '#assets/load-file.svg';
import { ReactComponent as PersonIcon } from '#assets/profile.svg';

export const TEXTS = [
  {
    text: i18next.t('ImageCropper:load'),
    ImgComponent: LoadFileIcon
  },
  {
    text: i18next.t('ImageCropper:illumination'),
    ImgComponent: LightBulbIcon
  },
  {
    text: i18next.t('ImageCropper:frontPhoto'),
    ImgComponent: PersonIcon
  }
];
