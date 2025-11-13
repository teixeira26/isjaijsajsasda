/* eslint-disable id-length */
import qs from 'qs';
import { isEmptyObject } from '@Zerf-dev/utils';

import { NOTIFICATION_DATE_FROM } from '#constants/pjn/notifications.js';
import { mapNotificationsFilters } from '#mappers/pjn/notifications.js';
import { getWithSession } from '#utils/request.js';

const getNotificationsWithFilters = (filters = {}) =>
  `https://notif.pjn.gov.ar/notificaciones/cedulas/find.do?dc=1658402772343&page=1&start=0&limit=25${
    isEmptyObject(filters) ? '' : `&${qs.stringify(filters)}`
  }`;

export const getNotificationsWithFiltersRequest =
  ({ client, filters = { dateFrom: NOTIFICATION_DATE_FROM } }) =>
  () =>
    getWithSession({
      client,
      url: getNotificationsWithFilters(mapNotificationsFilters(filters))
    });

export const getNotificationPageRequest =
  ({ client }) =>
  () =>
    getWithSession({ url: 'https://notif.pjn.gov.ar/', client });
