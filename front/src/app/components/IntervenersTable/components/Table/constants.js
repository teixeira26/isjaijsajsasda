import i18next from 'i18next';

import styles from '../../styles.module.scss';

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
    label: i18next.t(`IntervenersTableHeaders:${HEADER_IDS.TYPE}`)
  },
  {
    id: HEADER_IDS.NAME,
    label: i18next.t(`IntervenersTableHeaders:${HEADER_IDS.NAME}`)
  },
  {
    id: HEADER_IDS.EMAIL,
    label: i18next.t(`IntervenersTableHeaders:${HEADER_IDS.EMAIL}`),
    className: styles.inputFieldHeader
  },
  {
    id: HEADER_IDS.CONTACT,
    label: i18next.t(`IntervenersTableHeaders:${HEADER_IDS.CONTACT}`),
    className: styles.inputFieldHeader
  },
  { id: HEADER_IDS.EDIT }
];
