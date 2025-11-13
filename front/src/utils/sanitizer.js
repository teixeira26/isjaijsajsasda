import { isEmptyObject } from '@Zerf-dev/utils';

import { removeFalsyValues } from './object';

export const sanitizeArray = values => values.map(removeFalsyValues).filter(value => !isEmptyObject(value));
