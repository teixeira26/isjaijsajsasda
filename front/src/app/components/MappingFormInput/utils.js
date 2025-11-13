import { getComposedKeyValue } from '@Zerf-dev/utils';

export const getError = (errors, name) => getComposedKeyValue(errors, name.split('.'))?.message;
