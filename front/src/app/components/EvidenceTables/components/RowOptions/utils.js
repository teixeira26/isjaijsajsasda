import i18next from 'i18next';

import { ReactComponent as Edit } from '#assets/edit.svg';
// TODO: uncommment when is implemented
// import { ReactComponent as Calendar } from '#assets/calendar.svg';
import { ReactComponent as Delete } from '#assets/delete.svg';

import { BUTTONS_IDS } from './constants';

const I18N_RESOURCE = 'Buttons';

export const getButtons = ({ onDelete, onEdit }) => [
  // {
  //   id: BUTTONS_IDS.SCHEDULE,
  //   label: i18next.t(`${I18N_RESOURCE}:${BUTTONS_IDS.SCHEDULE}`),
  //   children: <Calendar />,
  //   onClick: onSchedule
  // },
  {
    id: BUTTONS_IDS.EDIT,
    label: i18next.t(`${I18N_RESOURCE}:${BUTTONS_IDS.EDIT}`),
    children: <Edit />,
    onClick: onEdit
  },
  {
    id: BUTTONS_IDS.DELETE,
    label: i18next.t(`${I18N_RESOURCE}:${BUTTONS_IDS.DELETE}`),
    children: <Delete />,
    onClick: onDelete
  }
];
