import { NOT_NUMERIC_KEYS } from './constants';

export const numberInputValidation = (type, event) =>
  type === 'number' && NOT_NUMERIC_KEYS.some(key => key === event.key);
