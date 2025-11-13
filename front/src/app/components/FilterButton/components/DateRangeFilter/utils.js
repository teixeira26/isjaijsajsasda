import { format } from 'date-fns';
import i18next from 'i18next';
import { isEmptyObject } from '@Zerf-dev/utils';

export const formatDate = date => date && format(date, 'dd-MM-yyyy');

export const getDateRangeLabel = dateRange =>
  i18next.t('DateRangeFilter:label', { from: formatDate(dateRange?.from), to: formatDate(dateRange?.to) });

export const hasEmptyValue = (object = {}) =>
  isEmptyObject(object) || Object.values(object).includes(undefined);
