import i18next from 'i18next';

import { ReactComponent as Star } from '#assets/star.svg';
import { ReactComponent as StarActive } from '#assets/active-favorite.svg';

import { SELECT_OPTIONS_IDS, BUTTONS_IDS } from './constants';

export const selectOptions = ({ selectAll, unselectAll }) => [
  {
    id: SELECT_OPTIONS_IDS.SELECT_ALL,
    label: i18next.t(`SelectOptions:${SELECT_OPTIONS_IDS.SELECT_ALL}`),
    onClick: () => selectAll?.()
  },
  {
    id: SELECT_OPTIONS_IDS.UNSELECT_ALL,
    label: i18next.t(`SelectOptions:${SELECT_OPTIONS_IDS.UNSELECT_ALL}`),
    onClick: () => unselectAll?.()
  }
];

export const getButtons = ({ setFavourite = () => null, areAllFavourites }) => [
  {
    id: BUTTONS_IDS.FAVORITE,
    label: i18next.t(`Buttons:${BUTTONS_IDS.FAVORITE}`),
    Icon: areAllFavourites ? StarActive : Star,
    onClick: setFavourite
  }
];
