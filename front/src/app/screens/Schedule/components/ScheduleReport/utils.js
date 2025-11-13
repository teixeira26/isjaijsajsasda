import dayjs from 'dayjs';

import { formatDateESDayJs } from '#utils/date';
import { GET_MONTH } from '#utils/date/constants';
import { DEFAULT_LOCALE } from '#constants/locales';

export const formatRange = range => {
  const { from, to } = range;
  const sameMonth = from.getMonth() === to.getMonth();
  const fromDate = `${from.getDate()}${sameMonth ? '' : ` ${GET_MONTH.ES[from.getMonth()]}`}`;
  const toDate = formatDateESDayJs(to);
  return `${fromDate} - ${toDate}`;
};

export const formatMonth = month => dayjs(month).locale(DEFAULT_LOCALE).format('MMMM [de] YYYY');
