import i18next from 'i18next';

import { INVITATION_STATUS } from '#models/workspace';
import { buildDateAndTime } from '#utils/date';
import { mapArray } from '#utils/array';

import { COLORS, NAME_PENDING } from './constants';

const { PENDING, EXPIRED } = INVITATION_STATUS;

const getFullName = (item, currentUser) =>
  item?.isInvitation
    ? NAME_PENDING
    : currentUser?.id === item?.id
    ? i18next.t('Workspace:yourName', { name: item?.name })
    : `${item?.name} ${item?.surname}`;

const getConnection = item =>
  item?.isInvitation
    ? i18next.t(`Workspace:invitation${item.isExpired ? EXPIRED : PENDING}`)
    : buildDateAndTime(new Date(item.lastLogin));

export const getMembers = (members, currentUser) =>
  mapArray(members, item => ({
    ...item,
    name: getFullName(item, currentUser),
    color: COLORS[item.role],
    connection: getConnection(item),
    invitationStatus: item?.isInvitation ? (item?.isExpired ? EXPIRED : PENDING) : null
  }));
