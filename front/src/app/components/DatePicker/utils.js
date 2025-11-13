import { isDate } from '#utils/date';

import { MODE } from './constants';

export const getDefaultValue = mode => (mode === MODE.SINGLE ? new Date() : { from: null, to: null });

export const getDefaultMonth = value => (isDate(value) ? value : value?.from);
