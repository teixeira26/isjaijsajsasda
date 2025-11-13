import i18next from 'i18next';

export const singleValue = value => [{ value }];

export const arrayValue = (values, resource) =>
  Object.entries(values).map(([key, value]) => ({
    label: i18next.t(`${resource}:${key}`),
    value
  }));

export const withSections = (values, resource) =>
  values.map((value, index) => ({
    label: i18next.t(`${resource}:section`, { number: index + 1 }),
    value: arrayValue(value, resource)
  }));
