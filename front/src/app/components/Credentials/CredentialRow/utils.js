import i18next from 'i18next';

import { HEADER_IDS } from '../constants';

import { capitalizeEachFirstLetter } from '#utils/string';
import StatusBadge from '#components/StatusBadge';
import IconButton from '#components/IconButton';
import { ReactComponent as Delete } from '#assets/delete.svg';

import { CREDENTIAL_STATUS_LABEL } from './constants';

export const getCredentialRows = ({ credential, color, fullName, cuit, portal, onDelete }) =>
  [
    {
      id: HEADER_IDS.CREDENTIAL,
      child: credential,
      itemContainer: 'text-xs font-extrabold',
      className: `flex-column flex h-6 w-6 items-center justify-center rounded ${color}`
    },
    {
      id: HEADER_IDS.FULL_NAME,
      child: capitalizeEachFirstLetter(fullName),
      itemContainer: 'text-sm leading-6 text-miniShaft'
    },
    {
      id: HEADER_IDS.CUIT,
      child: cuit,
      itemContainer: 'text-sm leading-6 font-bold text-neutral-700'
    },
    {
      id: HEADER_IDS.PORTAL,
      value: portal,
      Component: StatusBadge,
      className: 'p-0',
      statusLabel: CREDENTIAL_STATUS_LABEL
    },
    {
      id: HEADER_IDS.DELETE,
      Component: IconButton,
      label: i18next.t('Buttons:delete'),
      onClick: onDelete,
      child: <Delete />,
      containerClassName: 'ml-2'
    }
  ].map(item => ({ ...item, itemContainer: `${item.itemContainer} flex flex-row justify-start` }));
