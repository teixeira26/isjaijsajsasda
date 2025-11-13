import i18next from 'i18next';

export const HEADER_IDS = {
  PROSECUTION: 'prosecution',
  PROSECUTOR: 'prosecutor'
};

export const HEADERS = [HEADER_IDS.PROSECUTION, HEADER_IDS.PROSECUTOR].map(id => ({
  id,
  label: i18next.t(`IntervenersTableHeaders:${id}`),
  className: '!pl-6'
}));
