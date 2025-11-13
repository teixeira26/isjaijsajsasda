import i18next from 'i18next';

export const HEADER_IDS = {
  CREDENTIAL: 'credential',
  FULL_NAME: 'fullName',
  CUIT: 'cuit',
  PORTAL: 'portal',
  DELETE: 'delete'
};

export const HEADERS = [
  { id: HEADER_IDS.CREDENTIAL, label: i18next.t('Credentials:credential') },
  { id: HEADER_IDS.FULL_NAME, label: i18next.t('Credentials:fullName') },
  { id: HEADER_IDS.CUIT, label: i18next.t('Credentials:cuit') },
  { id: HEADER_IDS.PORTAL, label: i18next.t('Credentials:portal') },
  { id: HEADER_IDS.DELETE }
];

export const PAGE_SIZE = 7;

export const COLORS = [
  'bg-primary-100',
  'bg-primary-150',
  'bg-primary-200',
  'bg-secondary-200',
  'bg-secondary-300',
  'bg-violet-100',
  'bg-violet-300',
  'bg-aqua-100',
  'bg-danger-100',
  'bg-warning-100'
];
