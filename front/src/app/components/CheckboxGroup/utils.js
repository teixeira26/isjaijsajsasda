import { isArray } from '@Zerf-dev/utils';

export const optionsMapper = options =>
  options.map(({ value, ...props }) => ({
    ...props,
    value: isArray(value) ? value : [value]
  }));
