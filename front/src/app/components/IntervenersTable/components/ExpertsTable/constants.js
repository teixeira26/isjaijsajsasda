import i18next from 'i18next';

export const HEADER_IDS = {
  PROFESSION: 'profession',
  NAME: 'name',
  EMAIL: 'email',
  CONTACT: 'contact',
  EDIT: 'edit'
};

export const HEADERS = [
  {
    id: HEADER_IDS.PROFESSION,
    label: i18next.t(`IntervenersTableHeaders:${HEADER_IDS.PROFESSION}`),
    className: '!pl-6'
  }
];
