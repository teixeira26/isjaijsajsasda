import i18next from 'i18next';

export const HEADER_IDS = {
  TYPE: 'type',
  NAME: 'name',
  EMAIL: 'email',
  CONTACT: 'contact',
  EDIT: 'edit'
};

export const HEADERS = [
  {
    id: HEADER_IDS.TYPE,
    label: i18next.t(`IntervenersTableHeaders:${HEADER_IDS.TYPE}`),
    className: '!pl-6'
  }
];
