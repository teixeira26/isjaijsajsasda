import i18next from 'i18next';

import { BUTTON_INTENTS } from '../StyledButton/constants';

import { LOADING_PROPS } from './constants';

export const createCropperButtons = ({ handleCancel, handleImageUpload, uploadImageLoading }) => [
  {
    type: 'button',
    stylized: true,
    intent: BUTTON_INTENTS.SECONDARY,
    buttonChildren: i18next.t('ImageCropper:cancel'),
    onClick: handleCancel
  },
  {
    type: 'button',
    loading: uploadImageLoading,
    loadingProps: LOADING_PROPS,
    stylized: true,
    buttonChildren: i18next.t('ImageCropper:upload'),
    onClick: handleImageUpload
  }
];
