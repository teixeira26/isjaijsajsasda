import i18next from 'i18next';

import { ReactComponent as Document } from '#assets/document.svg';
import { ReactComponent as Image } from '#assets/image.svg';
import { DOC_TYPES, IMAGE_TYPES } from '#constants/files';

const I18N_RESOURCE = 'TaskModal';

const BUTTONS_IDS = {
  DOCUMENT: 'document',
  IMAGE: 'image'
};

export const OPTIONS = [
  {
    id: BUTTONS_IDS.DOCUMENT,
    Icon: Document,
    acceptedTypes: DOC_TYPES
  },
  {
    id: BUTTONS_IDS.IMAGE,
    Icon: Image,
    acceptedTypes: IMAGE_TYPES
  }
].map(({ id, acceptedTypes, ...props }) => ({
  id,
  label: i18next.t(`${I18N_RESOURCE}:${id}`),
  value: acceptedTypes,
  className: 'flex flex-row items-center justify-start gap-x-2',
  ...props
}));
