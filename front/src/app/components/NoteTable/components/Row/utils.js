import { dateToUTC } from '@Zerf-dev/utils';

import { HEADER_IDS } from '../../constants';

import { buildDateDDMMYYY } from '#utils/date';

export const getRowComponents = ({ date, intervener, detail }) => [
  {
    id: HEADER_IDS.DATE,
    child: buildDateDDMMYYY(dateToUTC(new Date(date)))
  },
  {
    id: HEADER_IDS.INTERVENER,
    child: intervener
  },
  {
    id: HEADER_IDS.DETAIL,
    child: detail
  }
];
