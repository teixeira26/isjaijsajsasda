import { getHash } from '#utils/hash';
import { getFullNameFirstLetters } from '#models/user';
import { deleteLastItem, mapArray } from '#utils/array';

import { COLORS, HEADERS, HEADER_IDS } from './constants';

export const getCredentialItems = credentials =>
  mapArray(credentials, item => {
    const id = item.cuit || item.username || item.id || 'default';
    const hash = getHash(id);
    const index = hash % COLORS.length;
    return { ...item, credential: getFullNameFirstLetters(item.fullName || ''), color: COLORS[index] };
  });

export const getCredentialHeaders = onDelete =>
  (onDelete ? HEADERS : deleteLastItem(HEADERS)).map(header => ({
    ...header,
    className: 'flex flex-row justify-start pl-3',
    labelClassName: 'font-barlow',
    field: header.id === HEADER_IDS.FULL_NAME ? 'fullName' : null
  }));
